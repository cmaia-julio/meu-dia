"use strict";
/* Meu dia — app offline do Júlio.
   Sem Muse, sem IA. Os dados ficam neste aparelho (localStorage).
   Quando há internet e o Client ID do Google está configurado,
   o botão "Sincronizar" conversa com o Google Tarefas e as planilhas.
   As planilhas são as principais; o app nunca apaga nada nelas. */

const FONTES = {
  trilha: "1O6NmNcttTO3pVarEmJ_mZWt1RH854byvkx7hb8VbOr8",     // bloco_estudos_pnd_docencia_letras
  postagens: "1UF-ZPw2aOOMcKv9OmU-7zYgRIDy80R6XobI3pdTK70Q",  // POSTAGENS (principal, só leitura aqui)
  diario: "1XQnsZiDHmBiDliGMkBs_rgfTagEhCSdgU4OB0eFqBek",     // Diário de sintomas (principal)
  financas: "1_8Qc1eHPTMGkVOLAbpbmWbLqXcDYizJqiOBbhbBChH4", // Finanças por banco e cartão — nova (30/12/2026)
  solicitacoes: "1uyRsGDgTRzZ_eN-uL7WULjedMrd4X1MDgpcgqSEf3Js", // MINHAS SOLICITAÇÕES
  orcamentos: "1kemGYyWVUgCk2y3t7eDJ0IIhAvfua8sPvMYSikkAam0", // Orçamentos
  ondeParei: "1jYadcdS9DSjAO1R5Zddxy_h-mHss7Dr60YzEl7of-4k",  // ONDE PAREI
  pedagogico: "1cHhzS3qVKiXcPDAx-UYHOFpNLlXJgwVui_7NSYt06eA" // Pedagógico — por botão
};
const BANCOS = ["Itaú", "Inter", "Santander", "Jota"]; // bancos da planilha nova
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
  const p = iso.split("-");
  return p[2] + "/" + p[1] + "/" + p[0];
}
function reais(v) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
function novoId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

function estadoInicial() {
  return {
    tarefas: [
      { id: novoId(), texto: "Atividades de hoje", feita: false, data: hojeISO(), exemplo: true,
        subtarefas: [
          { id: novoId(), texto: "lavar roupa", feita: false },
          { id: novoId(), texto: "Exemplo: outra subtarefa", feita: true }
        ] }
    ],
    compromissos: [],      // {id,texto,data,hora,googleId} — com hora, vão para o Google Agenda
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
    bancos: ["Itaú", "Inter", "Santander", "Jota"], // bancos da planilha (histórico/saldo)
    bancosOpcoes: ["Itaú", "Inter", "Jota"], // v.125: bancos das listas de escolha (Santander fora, histórico preservado)
    saldosBancos: {},      // {Itaú: -60.52, ...} lidos do RESUMO
    extratoBancos: {},     // {Itaú: [4 mais recentes], ...} lidos do EXTRATO (v.128)
    extratoCompleto: [],   // todos os lançamentos ativos (planejamento/contas)
    cartaoNovo: null,      // {limiteTotal, limiteDisponivel, divida, fatura}
    contasPagar: [],       // contas pendentes da guia CONTAS A PAGAR
    alertasFin: { creditoPct: 80, saldoBaixo: 50 },
    chequePlanilha: null,  // {limite, usado, sobrou} da guia do mês
    ondeParei: [], pedagogico: null,
    trilhaAtual: 1,        // v.123: trilha de estudos atual (1–15), só neste aparelho
    fila: [],              // lançamentos esperando sincronizar
    remocoesHistoricas: [], // v.121: linhas antigas cuja remoção ele confirmou (não voltam na tela)
    cartaoCompleto: [],    // v.126: todos os movimentos ativos do cartão (conferir duplicados)
    duplicadosConfirmados: [], // v.126: grupos iguais que ele confirmou serem dois mesmo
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
  // Finanças planilha nova (v.110): campos novos sem apagar nada do aparelho.
  if (!estado.saldosBancos) estado.saldosBancos = {};
  if (!estado.extratoBancos) estado.extratoBancos = {};
  if (!Array.isArray(estado.extratoCompleto)) estado.extratoCompleto = [];
  if (!Array.isArray(estado.contasPagar)) estado.contasPagar = [];
  if (!estado.alertasFin) estado.alertasFin = { creditoPct: 80, saldoBaixo: 50 };
  estado.bancos = BANCOS.slice();
  // v.125: lista de bancos das escolhas — Santander sai das opções
  // (pedido dele), sem apagar lançamentos/histórico/saldo existentes.
  if (!Array.isArray(estado.bancosOpcoes) || estado.bancosOpcoes.length === 0) {
    estado.bancosOpcoes = ["Itaú", "Inter", "Jota"];
  }
  estado.bancosOpcoes = estado.bancosOpcoes.filter(function (b) {
    return String(b).trim() && normalizarBanco(b) !== "Santander";
  });
  if (estado.bancosOpcoes.length === 0) estado.bancosOpcoes = ["Itaú", "Inter", "Jota"];
  estado.medicacoes.forEach(function (m) { if (typeof m.dose !== "string") m.dose = ""; });
  if (!Array.isArray(estado.fila)) estado.fila = [];
  // Identificador único por operação (30/12): itens antigos ganham um e
  // ele fica gravado na fila, para a nova tentativa nunca duplicar.
  estado.fila.forEach(function (i) { if (!i.opId) i.opId = i.id || novoId(); if (!i.id) i.id = i.opId; });
  if (!Array.isArray(estado.remocoesHistoricas)) estado.remocoesHistoricas = [];
  if (!Array.isArray(estado.cartaoCompleto)) estado.cartaoCompleto = [];
  if (!Array.isArray(estado.duplicadosConfirmados)) estado.duplicadosConfirmados = [];
  if (!(estado.trilhaAtual >= 1 && estado.trilhaAtual <= 15)) estado.trilhaAtual = 1;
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
function enfileirar(item) {
  // Última alteração manda: se já há um item pendente igual, ele sai e fica só o novo.
  const chave = function (i) {
    if (i.tipo === "dose") return "dose|" + i.data + "|" + i.medicacao + "|" + i.horarioPrevisto;
    if (i.tipo === "registro-escrito") return "registro-escrito|" + i.data;
    if (i.tipo === "postagem-mover" || i.tipo === "postagem-status") return "postagem|" + i.titulo;
    if (i.tipo === "tema-caixa") return "caixa|" + i.tema;
    if (i.tipo === "limite-cartao" || i.tipo === "limite-cheque" || i.tipo === "alerta-config") return i.tipo;
    if (i.tipo === "tarefa-adiar") return "tarefa-adiar|" + i.tarefaId;
    if (i.tipo === "compromisso-adiar") return "compromisso-adiar|" + i.compromissoId;
    return null;
  };
  const minha = chave(item);
  if (minha) estado.fila = estado.fila.filter(function (i) { return chave(i) !== minha; });
  const idNovo = novoId();
  estado.fila.push(Object.assign({ id: idNovo, opId: idNovo, criadoEm: new Date().toISOString() }, item));
  salvar(); desenharFila();
  clearTimeout(window.__syncTimer);
  window.__syncTimer = setTimeout(function () { if (navigator.onLine && estado.config.clientId) sincronizar("pos-acao"); }, 3000);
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
  try { localStorage.setItem("meu-dia-ultima-tela", nome); } catch (e) {}
}
document.querySelectorAll("#menu button[data-tela]").forEach(function (btn) {
  btn.addEventListener("click", function () { abrirTela(btn.dataset.tela); });
});
document.querySelectorAll("[data-atalho]").forEach(function (btn) {
  btn.addEventListener("click", function () { abrirTela(btn.dataset.atalho); window.scrollTo(0, 0); });
});
/* v.124: "Início" no final de cada área volta à tela inicial. */
document.querySelectorAll("[data-inicio]").forEach(function (btn) {
  btn.addEventListener("click", function () { abrirTela("hoje"); window.scrollTo(0, 0); });
});
try {
  const ultima = localStorage.getItem("meu-dia-ultima-tela");
  if (ultima) abrirTela(ultima);
} catch (e) {}

/* ---------- cabeçalho e rede ---------- */
function desenharCabecalho() {
  const agora = new Date();
  document.getElementById("data-hoje").textContent =
    agora.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}
window.addEventListener("online", desenharCabecalho);
window.addEventListener("offline", desenharCabecalho);

function desenharFila() {
  const topo = document.getElementById("fila-topo");
  if (topo) {
    const nConflitos = (estado.fila || []).filter(function (i) { return i.conflito; }).length;
    const nDuplicados = possiveisDuplicados().length;
    const avisoDuplicados = nDuplicados
      ? " ⚠ " + nDuplicados + (nDuplicados === 1 ? " possível duplicação" : " possíveis duplicações") +
        " em Finanças para você conferir — nada foi apagado."
      : "";
    topo.textContent = (estado.fila.length === 0
      ? "✓ Sincronização em dia — nada pendente."
      : "⚠ " + estado.fila.length + (estado.fila.length === 1 ? " item esperando" : " itens esperando") + " sincronização." +
        (nConflitos ? " " + nConflitos + (nConflitos === 1 ? " conflito esperando" : " conflitos esperando") +
          " a sua decisão (em Finanças ou em Guardar e sincronizar)." : " Toque em ⟳ Sincronizar.")) +
      avisoDuplicados;
    topo.className = "status " + (estado.fila.length === 0 && !nDuplicados ? "online" : "offline");
  }
  const ult = document.getElementById("ultima-sync-topo");
  if (ult) ult.textContent = (estado.ultimaSync
    ? "Última sincronização: " + new Date(estado.ultimaSync).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + "."
    : "Ainda não sincronizou neste aparelho.") +
    (estado.ultimoErroSync ? " ⚠ Último erro: " + estado.ultimoErroSync : "");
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
function desenharCompromissos() {
  const ul = document.getElementById("lista-compromissos");
  const hoje = hojeISO();
  const deHoje = estado.compromissos
    .filter(c => c.data === hoje)
    .sort((a, b) => String(a.hora).localeCompare(String(b.hora)));
  ul.innerHTML = "";
  if (!deHoje.length) {
    ul.innerHTML = '<li class="vazio">Nenhum compromisso com hora hoje. Sincronize para trazer do Google Agenda.</li>';
  }
  deHoje.forEach(function (c) {
    const li = document.createElement("li");
    li.textContent = dataBR(c.data) + " · " + c.hora + " — " + c.texto + (c.googleId ? "" : " (esperando sincronizar)") + " ";
    li.appendChild(botaoAdiarCompromisso(c));
    ul.appendChild(li);
  });
  desenharProximos();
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
    guardarComFeedback(check, { executar: function () {
      const anterior = !!t.feita;
      t.feita = marcada; desenharTarefas(); desenharPrazos(); desenharResumo();
      enfileirar({ tipo: "tarefa-feita", tarefaId: t.id, texto: t.texto, feita: t.feita,
        anterior: anterior, googleId: t.googleId || null });
    } });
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
  linha.append(check, span, botaoAdiarTarefa(t), apagar);
  cartao.appendChild(linha);

  const ul = document.createElement("ul");
  ul.className = "lista subtarefas";
  ordenarFeitasPorBaixo(t.subtarefas || []).forEach(function (sub) {
    const li = document.createElement("li");
    if (sub.feita) li.className = "feita";
    const c = document.createElement("input");
    c.type = "checkbox"; c.checked = !!sub.feita;
    c.setAttribute("aria-label", "Marcar subtarefa como feita: " + sub.texto);
    c.addEventListener("change", function () {
      const marcada = c.checked;
      guardarComFeedback(c, { executar: function () {
        const anterior = !!sub.feita;
        sub.feita = marcada; desenharTarefas(); desenharPrazos();
        enfileirar({ tipo: "subtarefa-feita", tarefaId: t.id, subId: sub.id, texto: sub.texto,
          feita: sub.feita, anterior: anterior, googleId: sub.googleId || null });
      } });
    });
    const txt = document.createElement("span");
    txt.className = "texto"; txt.textContent = sub.texto;
    li.append(c, txt);
    ul.appendChild(li);
  });
  cartao.appendChild(ul);

  const form = document.createElement("form");
  form.className = "form-subtarefa";
  const campo = document.createElement("input");
  campo.type = "text"; campo.placeholder = "Nova subtarefa (ex.: lavar roupa)"; campo.autocomplete = "off";
  const btn = document.createElement("button");
  btn.type = "submit"; btn.textContent = "Adicionar subtarefa";
  form.append(campo, btn);
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    const texto = campo.value.trim();
    guardarComFeedback(btn, {
      executar: function () {
        if (!texto) return false;
        const sub = { id: novoId(), texto: texto, feita: false };
        t.subtarefas.push(sub);
        desenharTarefas(); desenharPrazos();
        enfileirar({ tipo: "subtarefa-nova", tarefaId: t.id, subId: sub.id, texto: texto });
      },
      limpar: function () { campo.value = ""; }
    });
  });
  cartao.appendChild(form);
  return cartao;
}
function desenharTarefas() {
  const caixa = document.getElementById("lista-tarefas");
  const hoje = hojeISO();
  const deHoje = ordenarFeitasPorBaixo(
    estado.tarefas.filter(t => !t.data || t.data <= hoje)
      .sort((a, b) => String(a.data).localeCompare(String(b.data)))
  );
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
function desenharMedicacoes() {
  const caixa = document.getElementById("lista-medicacoes");
  caixa.innerHTML = "";
  estado.medicacoes.forEach(function (med) {
    const linha = document.createElement("div");
    linha.className = "medicacao";
    const nome = document.createElement("strong");
    nome.textContent = med.nome + (med.dose ? " — dose: " + med.dose : "");
    const campo = document.createElement("input");
    campo.type = "text"; campo.value = med.horarios.join(", ");
    campo.setAttribute("aria-label", "Horários de " + med.nome);
    const mudar = document.createElement("button");
    mudar.type = "button"; mudar.textContent = "Mudar horários";
    mudar.addEventListener("click", function () {
      const novos = lerHorarios(campo.value);
      guardarComFeedback(mudar, { sincroniza: false, executar: function () {
        if (novos.length === 0) { alert("Escreva os horários assim: 06:00, 14:00, 22:00"); return false; }
        med.horarios = novos;
        desenharDiario();
      } });
    });
    const retirar = document.createElement("button");
    retirar.type = "button"; retirar.textContent = "Retirar";
    retirar.addEventListener("click", function () {
      if (!confirm("Retirar " + med.nome + " das medicações? O que já foi registrado continua guardado.")) return;
      guardarComFeedback(retirar, { sincroniza: false, executar: function () {
        estado.medicacoes = estado.medicacoes.filter(function (m) { return m.id !== med.id; });
        desenharDiario();
      } });
    });
    linha.appendChild(nome); linha.appendChild(campo);
    linha.appendChild(mudar); linha.appendChild(retirar);
    caixa.appendChild(linha);
  });
  if (estado.medicacoes.length === 0) {
    caixa.innerHTML = '<p class="vazio">Nenhuma medicação. Acrescente abaixo.</p>';
  }
}
(document.getElementById("form-medicacao") || document.createElement("form")).addEventListener("submit", function (ev) {
  ev.preventDefault();
  const nome = document.getElementById("nova-medicacao-nome").value.trim();
  const horarios = lerHorarios(document.getElementById("nova-medicacao-horarios").value);
  const doseNova = (document.getElementById("nova-medicacao-dose") || {}).value || "";
  guardarComFeedback(botaoDoFormulario(ev), { sincroniza: false,
    executar: function () {
      if (!nome) return false;
      if (horarios.length === 0) { alert("Escreva os horários assim: 06:00, 14:00, 22:00"); return false; }
      estado.medicacoes.push({ id: novoId(), nome: nome, horarios: horarios, dose: doseNova.trim() });
      desenharDiario();
    },
    limpar: function () {
      document.getElementById("nova-medicacao-nome").value = "";
      document.getElementById("nova-medicacao-horarios").value = "";
      const campoDose = document.getElementById("nova-medicacao-dose");
      if (campoDose) campoDose.value = "";
    } });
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
  if (problemas.length === 0) {
    const horarios = doses.map(function (d) { return horaCurta(d.previsto); });
    const lista = horarios.length === 1 ? horarios[0]
      : horarios.slice(0, -1).join(", ") + " e " + horarios[horarios.length - 1];
    return horaCurta(ultima) + " - Ciclo completado (" + lista + " tomados)";
  }
  return horaCurta(ultima) + " - " + problemas.join("; ");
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
  enfileirar({ tipo: "registro-escrito", data: data,
    texto: gerarTextoRegistroEscrito(doses), doses: doses });
  return true;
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
        if (estado.doses[hoje][chave]) {
          if (!confirm("Desmarcar " + med.nome + " das " + hora.replace(":00", "h") + "?")) return;
          guardarComFeedback(btn, { sincroniza: false, executar: function () {
            delete estado.doses[hoje][chave];
            desenharDiario();
          } });
        } else {
          const resposta = prompt(
            "Você tomou a " + med.nome + " das " + hora.replace(":00", "h") + "?\nA que horas você tomou?",
            hora);
          if (resposta === null) return;
          const m = resposta.trim().match(/^(\d{1,2})[:h](\d{2})?$/);
          if (!m) { alert("Não entendi a hora. Escreva assim: 06:00"); return; }
          const horaRegistro = String(m[1]).padStart(2, "0") + ":" + (m[2] || "00");
          guardarComFeedback(btn, { executar: function () {
            estado.doses[hoje][chave] = horaRegistro;
            desenharDiario();
            enfileirar({ tipo: "dose", data: hoje, medicacao: med.nome, dose: med.dose || "", horarioPrevisto: hora, horarioRegistrado: horaRegistro });
            talvezEnfileirarRegistroEscrito(hoje, hora);
          } });
        }
      });
      caixa.appendChild(btn);
    });
  });
  if (estado.medicacoes.length === 0) {
    caixa.innerHTML = '<p class="vazio">Nenhuma medicação cadastrada. Acrescente em “Minhas medicações”.</p>';
  }
  const ciclo = cicloDosesHoje();
  const elCiclo = document.getElementById("ciclo-doses");
  if (elCiclo) {
    /* v.128: pendente do Diário visível na própria tela (app na rua,
       sem internet): dose/resumo guardados aqui esperando sincronizar. */
    const pendDiario = (estado.fila || []).filter(function (i) {
      return i.tipo === "dose" || i.tipo === "registro-escrito" || i.tipo === "sintoma";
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
  // v.125 — leitura do Diário em cartões: cada registro um cartão
  // legível no celular (para ele e para o médico), no padrão visual
  // das outras áreas, cada informação identificada e completa.
  const ul = document.getElementById("lista-sintomas");
  const recentes = estado.sintomas.slice(-10).reverse();
  ul.innerHTML = recentes.length ? recentes.map(function (s) {
    return '<li class="fin-item cartao-sintoma"><div class="fin-item-texto">' +
      '<div class="campo-cartao"><span class="campo-rotulo">Data</span>' +
      '<span class="campo-valor">' + escHtml(dataBR(s.data)) + "</span></div>" +
      '<div class="campo-cartao"><span class="campo-rotulo">Hora</span>' +
      '<span class="campo-valor">' + escHtml(s.hora || "sem hora") + "</span></div>" +
      '<div class="campo-cartao"><span class="campo-rotulo">Sintoma / observação</span>' +
      '<span class="campo-valor">' + escHtml(s.texto || "") + "</span></div>" +
      "</div></li>";
  }).join("") : '<li class="vazio">Nenhuma anotação ainda.</li>';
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
      enfileirar({ tipo: "sintoma", data: anotacao.data, hora: anotacao.hora, texto: texto });
    },
    limpar: function () { campo.value = ""; }
  });
});

/* ---------- Finanças (planilha nova: RESUMO/EXTRATO/CARTÃO/CONTAS A PAGAR) ---------- */
/* v.125 — bancos: BANCOS = os da planilha (saldo/histórico, inclui
   Santander); bancosOpcoes = os das listas de escolha, que ele pode
   adicionar/retirar sem apagar nada. */
function bancosAtuais() {
  return (Array.isArray(estado.bancosOpcoes) && estado.bancosOpcoes.length)
    ? estado.bancosOpcoes.slice() : ["Itaú", "Inter", "Jota"];
}
function bancosConhecidos() {
  const todos = BANCOS.slice();
  bancosAtuais().forEach(function (b) { if (todos.indexOf(b) < 0) todos.push(b); });
  Object.keys(estado.saldosBancos || {}).forEach(function (b) {
    if (todos.indexOf(b) < 0) todos.push(b);
  });
  Object.keys(estado.extratoBancos || {}).forEach(function (b) {
    if (todos.indexOf(b) < 0) todos.push(b);
  });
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
  const daLista = bancosAtuais().concat(BANCOS).find(function (x) {
    return String(x).trim().toUpperCase() === b;
  });
  // Banco fora das listas (retirado por ele ou vindo da planilha):
  // o nome é preservado como está, para o histórico nunca sumir.
  return daLista || String(banco || "").trim();
}
function adicionarBancoOpcao(nome) {
  const limpo = String(nome || "").trim();
  if (!limpo) return { ok: false, motivo: "Escreva o nome do banco." };
  const ja = bancosAtuais().some(function (b) {
    return b.trim().toUpperCase() === limpo.toUpperCase();
  });
  if (ja) return { ok: false, motivo: "Esse banco já está na lista." };
  estado.bancosOpcoes = bancosAtuais().concat([limpo]);
  return { ok: true, banco: limpo };
}
function retirarBancoOpcao(nome) {
  const lista = bancosAtuais();
  if (lista.length <= 1) return { ok: false, motivo: "Deixe pelo menos um banco na lista." };
  estado.bancosOpcoes = lista.filter(function (b) { return b !== nome; });
  return { ok: true };
}
function valorPlanilha(texto) {
  if (typeof texto === "number") return texto;
  if (!texto) return 0;
  const limpo = String(texto).replace(/[R$\s.]/g, "").replace(",", ".");
  const v = parseFloat(limpo);
  return isNaN(v) ? 0 : v;
}
function escHtml(t) {
  return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function pendentesFila(tipos) {
  return (estado.fila || []).filter(function (i) { return tipos.indexOf(i.tipo) >= 0; });
}
/* ---------- v.118: datas suspeitas e duplicado parecido ---------- */
// Data fora do razoável (ano muito antigo/futuro, inválida) é DESTACADA
// para o Júlio conferir — nunca corrigida sozinha. Ex.: 10/01/2007.
function analisarData(texto) {
  const t = String(texto || "").trim();
  let ano = 0, mes = 0, dia = 0, m = null;
  if ((m = t.match(/^(\d{2})\/(\d{2})\/(\d{4})$/))) { dia = +m[1]; mes = +m[2]; ano = +m[3]; }
  else if ((m = t.match(/^(\d{4})-(\d{2})-(\d{2})$/))) { ano = +m[1]; mes = +m[2]; dia = +m[3]; }
  else return null;
  const d = new Date(ano, mes - 1, dia);
  if (d.getFullYear() !== ano || d.getMonth() !== mes - 1 || d.getDate() !== dia) return null;
  return d;
}
function dataSuspeita(texto) {
  const t = String(texto || "").trim();
  if (!t) return "sem data";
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
  const onde = novo.onde;
  if (onde === "cartao") {
    /* v.129: a conferência olha TODOS os movimentos guardados do
       cartão; o limite de 4 é só de exibição (ultimosCartao). */
    const movimentos = (estado.cartaoCompleto && estado.cartaoCompleto.length)
      ? estado.cartaoCompleto : (estado.ultimosCartao || []);
    movimentos.forEach(function (l) {
      candidatos.push({ data: l.data, descricao: l.historico, valor: l.valor, onde: "cartao" });
    });
  } else {
    ((estado.extratoBancos || {})[onde] || []).forEach(function (l) {
      candidatos.push({ data: l.data, descricao: l.historico, valor: l.valor, onde: onde });
    });
  }
  (estado.fila || []).forEach(function (i) {
    if (i.tipo === "financa") candidatos.push({ data: dataBR(i.data), descricao: i.historico, valor: i.valor, onde: normalizarBanco(i.banco), pendente: true });
    else if (i.tipo === "cartao") candidatos.push({ data: dataBR(i.data), descricao: i.historico, valor: i.valor, onde: "cartao", pendente: true });
    else if (i.tipo === "transferencia") candidatos.push({ data: dataBR(i.data), descricao: i.historico, valor: -Math.abs(i.valor), onde: normalizarBanco(i.origem), pendente: true });
    else if (i.tipo === "conta-pagar-baixa") candidatos.push({ data: dataBR(i.data), descricao: i.descricao, valor: -Math.abs(i.valor), onde: normalizarBanco(i.banco), pendente: true });
  });
  return candidatos.find(function (c) {
    return c.onde === onde && centavos(Math.abs(c.valor)) === centavos(Math.abs(novo.valor)) &&
      descricaoParecida(c.descricao, novo.descricao) &&
      (mesmaDataTexto(c.data, novo.data) ||
       normalizarDescricao(c.descricao) === normalizarDescricao(novo.descricao));
  }) || null;
}
function parecidoConta(nova) {
  const candidatos = (estado.contasPagar || []).map(function (c) {
    return { data: c.vencimento, descricao: c.descricao, valor: c.valor, banco: c.banco };
  });
  (estado.fila || []).forEach(function (i) {
    if (i.tipo === "conta-pagar-nova") candidatos.push({
      data: dataBR(i.data), descricao: i.descricao, valor: i.valor,
      banco: normalizarBanco(i.banco), pendente: true });
  });
  return candidatos.find(function (c) {
    return normalizarBanco(c.banco) === normalizarBanco(nova.banco) &&
      centavos(Math.abs(c.valor)) === centavos(Math.abs(nova.valor)) &&
      descricaoParecida(c.descricao, nova.descricao) &&
      (mesmaDataTexto(c.data, nova.data) ||
       normalizarDescricao(c.descricao) === normalizarDescricao(nova.descricao));
  }) || null;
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
    if (l.situacao === "Previsto") return; // previsto é compromisso, não lançamento feito
    por({ onde: l.banco, guia: "EXTRATO", banco: l.banco, data: l.data,
      descricao: l.historico, valor: l.valor, obs: l.obs || "",
      origem: "confirmado na planilha" });
  });
  const movimentosCartao = (estado.cartaoCompleto && estado.cartaoCompleto.length)
    ? estado.cartaoCompleto : (estado.ultimosCartao || []);
  movimentosCartao.forEach(function (l) {
    por({ onde: "cartao", guia: "CARTÃO", banco: "", data: l.data,
      descricao: l.historico, valor: l.valor, obs: l.obs || "",
      origem: "confirmado na planilha" });
  });
  (estado.fila || []).forEach(function (i) {
    if (i.tipo === "financa" && i.situacao !== "Previsto") {
      por({ onde: normalizarBanco(i.banco), guia: "EXTRATO",
        banco: normalizarBanco(i.banco), data: dataBR(i.data),
        descricao: i.historico, valor: i.valor, pendente: true,
        filaId: i.id, origem: "aguardando envio neste aparelho" });
    } else if (i.tipo === "cartao") {
      por({ onde: "cartao", guia: "CARTÃO", banco: "", data: dataBR(i.data),
        descricao: i.historico, valor: i.valor, pendente: true,
        filaId: i.id, origem: "aguardando envio neste aparelho" });
    } else if (i.tipo === "transferencia") {
      const rotulo = "Transferência " + i.origem + " → " + i.destino + " — " + i.historico;
      por({ onde: normalizarBanco(i.origem), guia: "EXTRATO",
        banco: normalizarBanco(i.origem), data: dataBR(i.data),
        descricao: rotulo, valor: -Math.abs(i.valor), pendente: true,
        filaId: i.id, origem: "aguardando envio neste aparelho" });
      por({ onde: normalizarBanco(i.destino), guia: "EXTRATO",
        banco: normalizarBanco(i.destino), data: dataBR(i.data),
        descricao: rotulo, valor: Math.abs(i.valor), pendente: true,
        filaId: i.id, origem: "aguardando envio neste aparelho" });
    }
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
    "descrição, valor e banco/cartão — pode ser o mesmo lançamento criado em dois " +
    "aparelhos, mas também pode ser legítimo. <strong>Não apaguei nada.</strong> " +
    "Confira e decida em cada grupo:</p>" +
    grupos.map(function (grupo) {
      const primeiro = grupo.registros[0];
      const onde = primeiro.onde === "cartao" ? "💳 cartão" : "🏦 " + primeiro.onde;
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
  // Confirmado = planilha. Com pendentes = confirmado + fila, ainda não confirmado.
  const c = estado.cartaoNovo || {};
  const conf = { limiteTotal: c.limiteTotal || 0, limiteDisponivel: c.limiteDisponivel || 0,
    divida: c.divida || 0, fatura: c.fatura || 0 };
  const fila = pendentesFila(["cartao", "excluir-transacao", "editar-transacao", "mover-transacao"])
    .filter(function (i) { return i.tipo === "cartao" || i.guia === "CARTÃO" || i.destino === "cartao"; });
  const delta = fila.reduce(function (a, i) {
    if (i.tipo === "cartao") return a + (i.valor || 0);
    if (i.tipo === "excluir-transacao") return a - (i.valor || 0);
    if (i.tipo === "editar-transacao") return a + ((i.novoValor || 0) - (i.valor || 0));
    if (i.tipo === "mover-transacao" && i.destino === "cartao") return a + (i.valor < 0 ? Math.abs(i.valor) : -Math.abs(i.valor));
    if (i.tipo === "mover-transacao" && i.guia === "CARTÃO") return a - (i.valor || 0);
    return a;
  }, 0);
  return { confirmado: conf, nPendentes: fila.length, delta: delta,
    comPendentes: { limiteTotal: conf.limiteTotal,
      limiteDisponivel: conf.limiteDisponivel - delta,
      divida: conf.divida + delta, fatura: conf.fatura + delta } };
}
function contasPendentesComFila() {
  const conf = (estado.contasPagar || []).filter(function (c) { return c.status === "Pendente"; });
  const totalConf = conf.reduce(function (a, c) { return a + Math.abs(c.valor || 0); }, 0);
  const novas = pendentesFila(["conta-pagar-nova"]);
  const baixas = pendentesFila(["conta-pagar-baixa"]);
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
function saldosComPendentes() {
  // Saldo da planilha + só o que ainda está na fila (não conta duas vezes).
  const s = {};
  bancosConhecidos().forEach(function (b) { s[b] = (estado.saldosBancos && estado.saldosBancos[b]) || 0; });
  (estado.fila || []).forEach(function (item) {
    if (item.tipo === "financa") {
      const b = normalizarBanco(item.banco);
      if (b && item.situacao !== "Previsto") s[b] += item.valor;
    } else if (item.tipo === "transferencia") {
      const o = normalizarBanco(item.origem), d = normalizarBanco(item.destino);
      if (o) s[o] -= Math.abs(item.valor);
      if (d) s[d] += Math.abs(item.valor);
    } else if (item.tipo === "conta-pagar-baixa" || item.tipo === "situacao-transacao") {
      const b = normalizarBanco(item.banco);
      if (b) s[b] += item.tipo === "situacao-transacao" ? (item.valor || 0) : -Math.abs(item.valor);
    } else if (item.tipo === "excluir-transacao" && item.guia === "EXTRATO") {
      const b = normalizarBanco(item.banco);
      if (b) s[b] -= item.valor;
    } else if (item.tipo === "editar-transacao" && item.guia === "EXTRATO") {
      const b = normalizarBanco(item.banco);
      if (b) s[b] += (item.novoValor || 0) - (item.valor || 0);
    } else if (item.tipo === "mover-transacao") {
      if (item.guia === "EXTRATO") {
        const b = normalizarBanco(item.banco);
        if (b) s[b] -= item.valor;
      }
      if (item.destino && item.destino !== "cartao") {
        const d = normalizarBanco(item.destino);
        const v = item.guia === "CARTÃO"
          ? (item.valor > 0 ? -Math.abs(item.valor) : Math.abs(item.valor)) : item.valor;
        if (d) s[d] += v;
      }
    }
  });
  return s;
}
function linhaExtratoHtml(l, guia) {
  const mover = guia === "EXTRATO"
    ? '<option value="mover-cartao">Mover p/ cartão de crédito</option>' +
      bancosAtuais().filter(function (b) { return b !== l.banco; }).map(function (b) {
        return '<option value="mover-banco:' + b + '">Mover p/ ' + b + "</option>"; }).join("")
    : bancosAtuais().map(function (b) {
        return '<option value="mover-banco:' + b + '">Mover p/ ' + b + "</option>"; }).join("");
  const sit = l.situacao || (l.rotulo === "previsto" ? "Previsto" : "Realizado");
  const rotuloSit = guia !== "EXTRATO" ? (l.rotulo || "")
    : sit === "Previsto" ? (l.valor < 0 ? "não paga · vence " + (l.data || "") : "entrada prevista")
    : (l.valor < 0 ? "paga" : "recebida");
  const opSit = guia === "EXTRATO"
    ? (sit === "Previsto"
      ? '<option value="situacao-realizado">' + (l.valor < 0 ? "Marcar como paga" : "Marcar como recebida") + "</option>"
      : '<option value="situacao-previsto">' + (l.valor < 0 ? "Marcar como não paga" : "Marcar como prevista") + "</option>")
    : "";
  return '<li class="fin-item"><div class="fin-item-texto">' + escHtml(l.data || "") +
    avisoDataHtml(l.data) + " · " + escHtml(l.historico || "") +
    (rotuloSit ? " · " + escHtml(rotuloSit) : "") +
    ' · <strong class="fin-item-valor">' + reais(l.valor) + "</strong></div>" +
    '<div class="fin-item-acoes fin-acoes-uma">' +
    '<select class="acao-fin" data-acao="' + guia + '" data-banco="' + escHtml(l.banco || "") +
    '" data-hist="' + encodeURIComponent(l.historico || "") + '" data-valor="' + l.valor +
    '" data-data="' + escHtml(l.data || "") + '" data-obs="' + encodeURIComponent(l.obs || "") +
    '" data-situacao="' + escHtml(sit) + '"><option value="">Ação ▾</option>' + opSit + '<option value="excluir">Excluir</option>' +
    '<option value="editar">Editar</option>' + mover + "</select></div></li>";
}
// --- Prévia visual "Meu dinheiro" (só no teste, NÃO aplicada aqui) ---
// Separável da sincronização: aplicar depois = portar do teste apenas
// (1) a seção de finanças do index.html, (2) os estilos .hero* do
// styles.css e (3) textos/leituras dentro de desenharFinancas().
// NÃO tocar em sincronizar/sincronizarDeVerdade, na fila (enfileirar),
// nos envios (enviar*/baixar*/excluir*/editar*/mover*/patchProtegido) nem
// nos handlers que enfileiram. Elementos novos da prévia (fin-tem etc.)
// precisam de guarda "if (el)" aqui, como os demais, para a tela antiga
// e a nova conviverem sem quebrar a sincronização.

function desenharPlanejamento() {
  const caixa = document.getElementById("fin-planejamento"); if (!caixa) return;
  const campoMes = document.getElementById("plan-mes");
  if (campoMes && !campoMes.value) campoMes.value = hojeISO().slice(0,7);
  const mes = (campoMes && campoMes.value) || hojeISO().slice(0,7);
  const noMes = function (data) { const d = analisarData(data); return d && (d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")) === mes; };
  const todos = estado.extratoCompleto || [];
  const compromissos = todos.filter(function(l){ return l.situacao==="Previsto" && l.valor<0 && noMes(l.data); });
  const entradas = todos.filter(function(l){ return l.situacao==="Previsto" && l.valor>0 && noMes(l.data); });
  const totalComp = compromissos.reduce(function(a,l){return a+Math.abs(l.valor);},0);
  const totalEnt = entradas.reduce(function(a,l){return a+l.valor;},0);
  const saldo = bancosConhecidos().reduce(function(a,b){return a+((estado.saldosBancos&&estado.saldosBancos[b])||0);},0);
  const fatura = (estado.cartaoNovo && estado.cartaoNovo.fatura) || 0;
  const possivelFatura = compromissos.filter(function(l){ return /cart[aã]o|fatura/i.test(l.historico||""); });
  const escolhaCaixa = document.getElementById("plan-fatura-escolha");
  const escolha = document.getElementById("plan-fatura-modo");
  let descontoFatura = fatura, descontoComp = totalComp, aviso = "";
  if (possivelFatura.length && fatura > 0) {
    if (escolhaCaixa) escolhaCaixa.hidden = false;
    const modo = escolha ? escolha.value : "";
    if (!modo) { aviso = "⚠ Há um compromisso que pode ser a própria fatura. Escolha abaixo antes de eu juntar os valores — por enquanto mostro sem juntar."; descontoFatura = 0; }
    else if (modo === "mesma") { descontoComp = totalComp - possivelFatura.reduce(function(a,l){return a+Math.abs(l.valor);},0); aviso = "Contando a fatura uma só vez."; }
    else aviso = "Contando a fatura e o compromisso separados, como você escolheu.";
  } else if (escolhaCaixa) escolhaCaixa.hidden = true;
  const sobra = saldo - descontoComp - descontoFatura;
  caixa.innerHTML =
    "<p>Saldo atual confirmado: <strong>" + reais(saldo) + "</strong></p>" +
    "<p>Compromissos não pagos do mês: <strong>" + reais(descontoComp) + "</strong>" +
    (compromissos.length ? " (" + compromissos.map(function(l){return escHtml(l.historico)+" "+reais(Math.abs(l.valor));}).join("; ") + ")" : "") + "</p>" +
    "<p>Fatura do cartão (uma vez): <strong>" + reais(descontoFatura) + "</strong></p>" +
    "<p style=\"font-size:22px\">Sobra depois de pagar: <strong>" + reais(sobra) + "</strong></p>" +
    "<p>Entradas previstas do mês, separadas (ainda não são dinheiro disponível): <strong>" + reais(totalEnt) + "</strong>" +
    (entradas.length ? " (" + entradas.map(function(l){return escHtml(l.historico)+" "+reais(l.valor);}).join("; ") + ")" : "") + "</p>" +
    (aviso ? "<p class=\"ajuda\">" + escHtml(aviso) + "</p>" : "");
}
function desenharFinancas() {
  const el = document.getElementById("fin-saldo"); if (!el) return;
  const saldos = saldosComPendentes();
  const total = bancosConhecidos().reduce(function (a, b) { return a + (saldos[b] || 0); }, 0);
  const totalConf = bancosConhecidos().reduce(function (a, b) {
    return a + ((estado.saldosBancos && estado.saldosBancos[b]) || 0); }, 0);
  el.textContent = reais(totalConf);
  el.style.color = totalConf < 0 ? "#b91c1c" : "#0c756c";
  const elPend = document.getElementById("fin-saldo-pendente");
  if (elPend) elPend.textContent = total !== totalConf
    ? "Com lançamentos aguardando envio, ainda não confirmado: " + reais(total)
    : "";
  const caixa = document.getElementById("fin-saldos-bancos");
  if (caixa) caixa.innerHTML = bancosConhecidos().map(function (b) {
    const conf = (estado.saldosBancos && estado.saldosBancos[b]) || 0;
    return '<div style="background:#f1f8f6;padding:12px;border-radius:10px">' +
      '<span style="display:block;color:#596d70;font-size:13px">🏦 ' + b + " (confirmado)</span>" +
      '<strong style="font-size:19px;color:' + (conf < 0 ? "#b91c1c" : "#2e1a6b") + '">' + reais(conf) + "</strong>" +
      (saldos[b] !== conf
        ? '<span style="display:block;color:#92400e;font-size:13px">⏳ aguardando envio, ainda não confirmado: ' + reais(saldos[b]) + "</span>"
        : "") + "</div>";
  }).join("");
  const cartInfo = cartaoComPendentes();
  const cart = cartInfo.confirmado;
  const set = function (id, v) { const e = document.getElementById(id); if (e) e.textContent = reais(v || 0); };
  const setPend = function (id, v, mostrar) {
    const e = document.getElementById(id);
    if (e) e.textContent = mostrar
      ? "⏳ aguardando envio, ainda não confirmado: " + reais(v) : "";
  };
  set("fin-cartao-limite", cart.limiteDisponivel);
  set("fin-fatura", cart.fatura);
  setPend("fin-cartao-limite-pendente", cartInfo.comPendentes.limiteDisponivel, cartInfo.nPendentes > 0);
  setPend("fin-fatura-pendente", cartInfo.comPendentes.fatura, cartInfo.nPendentes > 0);
  const avisoPend = document.getElementById("fin-aviso-pendente");
  if (avisoPend) {
    const nPend = (estado.fila || []).filter(function (i) {
      return ["financa", "cartao", "transferencia", "conta-pagar-nova", "conta-pagar-baixa", "conta-pagar-editar", "conta-pagar-excluir", "excluir-transacao", "editar-transacao", "mover-transacao", "remover-linha-historica", "situacao-transacao"].indexOf(i.tipo) >= 0;
    }).length;
    avisoPend.textContent = nPend
      ? "⚠ Valores grandes são os confirmados da planilha. Linhas com ⏳ incluem " + nPend +
        " lançamento(s) aguardando envio, ainda não confirmados."
      : "Valores confirmados da planilha, sem lançamento aguardando envio.";
  }
  const us = document.getElementById("fin-ultima-sync");
  if (us) us.textContent = estado.ultimaSync
    ? "Última sincronização: " + new Date(estado.ultimaSync).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + "."
    : "Ainda não sincronizou neste aparelho.";
  const erroSync = document.getElementById("fin-erro-sync");
  if (erroSync) erroSync.textContent = estado.ultimoErroSync
    ? "⚠ Último erro de sincronização: " + estado.ultimoErroSync +
      " O que não foi continua guardado neste aparelho."
    : "";
  // v.121: remoção confirmada por ele não volta na tela, mesmo que uma
  // sincronização releia a planilha antes da remoção chegar lá.
  const removidasConfirmadas = estado.remocoesHistoricas || [];
  // Linhas antigas marcadas Excluído/Substituído na planilha: só saem de
  // verdade com backup + confirmação do Júlio, aqui no app.
  const hist = document.getElementById("fin-historicas");
  if (hist) {
    const antigas = (estado.linhasHistoricasFinancas || []).filter(function (l) {
      if (removidasConfirmadas.indexOf(chaveHistorica(l)) >= 0) return false;
      // Remoção já pedida e aguardando envio: sai da lista na hora e
      // aparece em "Esperando internet"; se der conflito/falha, volta
      // na próxima sincronização com o aviso.
      return !(estado.fila || []).some(function (i) {
        return i.tipo === "remover-linha-historica" && i.guia === l.guia &&
          i.descricao === l.descricao && centavos(Math.abs(i.valor)) === centavos(Math.abs(l.valor));
      });
    });
    hist.innerHTML = antigas.length
      ? '<h3 style="background:#92400e;color:#fff;padding:10px;border-radius:10px">🗂 Linhas antigas na planilha (' + antigas.length + ')</h3>' +
        '<p class="ajuda">Estão marcadas Excluído/Substituído e não contam nos totais. ' +
        'Não apago sem a sua confirmação: ao tocar, primeiro baixa um backup e depois pergunta.</p><ul class="lista">' +
        antigas.map(function (l) {
          return '<li class="fin-item"><div class="fin-item-texto">' + escHtml(l.data || "") +
            avisoDataHtml(l.data) + " · " + escHtml(l.descricao || "") +
            ' · <strong class="fin-item-valor">' + reais(Math.abs(l.valor || 0)) +
            "</strong> · " + escHtml(l.guia || "") + " · " + escHtml(l.situacao || "") + "</div>" +
            '<div class="fin-item-acoes fin-acoes-uma">' +
            '<button class="btn-remover-historica" data-remover-historica="' +
            encodeURIComponent(JSON.stringify(l)) + '">Remover de verdade</button></div></li>';
        }).join("") + "</ul>"
      : "";
  }
  desenharDuplicados();
  desenharBancosOpcoes();
  const ld = document.getElementById("lanc-data");
  if (ld && !ld.value && document.activeElement !== ld) ld.value = hojeISO();
  atualizarCampoDestino();
  // ⏳ Esperando internet, logo acima do Novo lançamento.
  const pend = document.getElementById("fin-pendentes");
  if (pend) {
    const pf = (estado.fila || []).filter(function (i) {
      return ["financa", "cartao", "transferencia", "conta-pagar-nova", "conta-pagar-baixa",
              "conta-pagar-editar", "conta-pagar-excluir", "remover-linha-historica",
              "excluir-transacao", "editar-transacao", "mover-transacao",
              "restaurar-transacao", "limite-cartao", "alerta-config"].indexOf(i.tipo) >= 0;
    });
    pend.innerHTML = pf.length
      ? '<h3 style="background:#b45309;color:#fff;padding:10px;border-radius:10px">⏳ Esperando internet (' + pf.length + ')</h3><ul class="lista">' +
        pf.map(function (i) {
          const onde = i.tipo === "cartao" ? "💳 cartão"
            : i.tipo === "transferencia" ? "🏦 " + i.origem + " → " + i.destino
            : "🏦 " + (normalizarBanco(i.banco) || i.banco || "");
          let linha = '<li class="fin-item"><div class="fin-item-texto">' +
            escHtml(i.historico || i.descricao || i.tipo) + ' · <strong class="fin-item-valor">' +
            reais(Math.abs(i.valor || 0)) + "</strong> · " + escHtml(onde) + "</div>";
          if (i.conflito) {
            const d = i.conflito.detalhe || {};
            linha += '<div style="background:#fef2f2;border:2px solid #b91c1c;padding:12px;border-radius:10px;margin-top:8px;font-size:17px">' +
              "<strong>⚠ Conflito — preciso da sua decisão.</strong><br>" +
              escHtml(i.conflito.mensagem || "") +
              (d.planilha ? "<br><strong>Na planilha:</strong> " + escHtml(d.planilha) : "") +
              (d.tentativa ? "<br><strong>O que você tentou:</strong> " + escHtml(d.tentativa) : "") +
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
  // v.123: Contas a pagar em cartões identificados (descrição,
  // vencimento, banco e valor completos), Pagar grande ao lado de Ação.
  const caixaContas = document.getElementById("fin-contas-lista");
  if (caixaContas) {
    const contas = (estado.contasPagar || []).filter(function (c) {
      return String(c.status || "Pendente").trim() === "Pendente";
    }).slice().sort(function (a, b) {
      return String(a.vencimento || "").localeCompare(String(b.vencimento || ""));
    });
    caixaContas.innerHTML = contas.length ? contas.map(function (c) {
      return '<li class="fin-item"><div class="fin-item-texto">' +
        '<div class="campo-cartao"><span class="campo-rotulo">Descrição</span>' +
        '<span class="campo-valor">' + escHtml(c.descricao || "") + "</span></div>" +
        '<div class="campo-cartao"><span class="campo-rotulo">Vencimento</span>' +
        '<span class="campo-valor">' + escHtml(c.vencimento || "sem data") +
        avisoDataHtml(c.vencimento) + "</span></div>" +
        '<div class="campo-cartao"><span class="campo-rotulo">Banco</span>' +
        '<span class="campo-valor">🏦 ' + escHtml(c.banco || "") + "</span></div>" +
        '<div class="campo-cartao"><span class="campo-rotulo">Valor</span>' +
        '<span class="campo-valor"><strong class="fin-item-valor">' +
        reais(Math.abs(c.valor || 0)) + "</strong></span></div></div>" +
        '<div class="fin-item-acoes">' +
        '<button class="btn-pagar" data-pagar-conta="' + encodeURIComponent(c.descricao || "") +
        '" data-valor="' + Math.abs(c.valor || 0) + '" data-banco="' + escHtml(c.banco || "") +
        '" data-vencimento="' + escHtml(c.vencimento || "") +
        '" data-obs="' + encodeURIComponent(c.obs || "") + '">Pagar</button>' +
        '<select class="acao-fin" data-acao-conta="' + encodeURIComponent(c.descricao || "") +
        '" data-valor="' + Math.abs(c.valor || 0) + '" data-banco="' + escHtml(c.banco || "") +
        '" data-vencimento="' + escHtml(c.vencimento || "") +
        '" data-obs="' + encodeURIComponent(c.obs || "") + '">' +
        '<option value="">Ação ▾</option><option value="editar">Editar</option>' +
        '<option value="excluir">Excluir</option></select></div></li>';
    }).join("")
      : '<li class="vazio">Nenhuma conta pendente. Sincronize para trazer da planilha.</li>';
  }
  // Quatro mais recentes de cada banco (v.128) e do cartão (v.129), com filtro.
  const f = window.__filtroExtrato || "tudo";
  const mostra = function (l, banco) {
    if (f === "tudo") return true;
    if (f === "entrada" || f === "saida") return l.tipo === f;
    if (f === "cartao") return banco === "cartao";
    return banco === f;
  };
  const extratos = document.getElementById("fin-extratos-bancos");
  if (extratos) extratos.innerHTML = bancosConhecidos().map(function (b) {
    const lista = ((estado.extratoBancos || {})[b] || []).filter(function (l) { return mostra(l, b); });
    if (f !== "tudo" && f !== "entrada" && f !== "saida" && f !== b) return "";
    return '<h3 id="fin-extrato-' + b + '" style="background:#0c756c;color:#fff;padding:10px;border-radius:10px">🏦 Extrato ' + b + "</h3>" +
      '<ul class="lista">' + (lista.length
        ? lista.map(function (l) { return linhaExtratoHtml(l, "EXTRATO"); }).join("")
        : '<li class="vazio">Nada aqui ainda. Sincronize para trazer da planilha.</li>') + "</ul>";
  }).join("");
  const ek = document.getElementById("fin-extrato-cartao");
  if (ek) {
    /* v.129: no máximo 4 na tela, mesmo se o aparelho ainda tiver
       guardada a lista antiga de 10 (antes da próxima sincronização).
       ultimosCartao já vem do mais recente para o mais antigo. */
    const lista = (estado.ultimosCartao || []).slice(0, 4)
      .filter(function (l) { return mostra(l, "cartao"); });
    ek.innerHTML = lista.length
      ? lista.map(function (l) { return linhaExtratoHtml(l, "CARTÃO"); }).join("")
      : '<li class="vazio">Nada aqui ainda. Sincronize para trazer da planilha.</li>';
    const titulo = document.getElementById("fin-titulo-cartao");
    if (titulo) titulo.style.display = (f === "tudo" || f === "entrada" || f === "saida" || f === "cartao") ? "" : "none";
    ek.style.display = titulo && titulo.style.display === "none" ? "none" : "";
  }
  desenharPlanejamento();
}
function jaNaFila(tipo, chave) {
  return (estado.fila || []).some(function (i) { return i.tipo === tipo && chave(i); });
}
document.addEventListener("change", function (ev) {
  const sc = ev.target.closest("[data-acao-conta]");
  if (sc && sc.value) {
    const descricao = decodeURIComponent(sc.dataset.acaoConta);
    const baseConta = { descricao: descricao, historico: descricao,
      banco: sc.dataset.banco || "", valor: parseFloat(sc.dataset.valor),
      vencimento: sc.dataset.vencimento || "",
      obsOriginal: decodeURIComponent(sc.dataset.obs || "") };
    const acaoConta = sc.value; sc.value = "";
    if (acaoConta === "excluir") {
      if (jaNaFila("conta-pagar-excluir", function (i) { return i.descricao === descricao && centavos(i.valor) === centavos(baseConta.valor); })) {
        alert("A exclusão dessa conta já está aguardando envio."); return;
      }
      if (!confirm("Excluir a conta " + descricao + " (" + reais(baseConta.valor) +
          ", vencimento " + (baseConta.vencimento || "sem data") + ")?\n\n" +
          "A linha sai da planilha de verdade. O débito, se já tiver sido lançado no extrato, não é apagado junto.")) return;
      guardarComFeedback(sc, { executar: function () {
        enfileirar(Object.assign({ tipo: "conta-pagar-excluir" }, baseConta));
        desenharFinancas();
      } });
    } else if (acaoConta === "editar") {
      const novaDesc = prompt("Descrição da conta:", descricao); if (novaDesc === null || !novaDesc.trim()) return;
      const novoValor = parseFloat((prompt("Valor (R$):", Math.abs(baseConta.valor).toFixed(2).replace(".", ",")) || "").replace(",", "."));
      if (!novoValor || novoValor <= 0) return;
      const novoVenc = prompt("Vencimento (DD/MM/AAAA):", baseConta.vencimento);
      if (novoVenc === null) return;
      if (dataSuspeita(novoVenc) && !confirm("⚠ Confira a data: " + novoVenc + " (" +
          dataSuspeita(novoVenc) + "). Guardar assim mesmo?")) return;
      const novoBanco = prompt("Banco de pagamento (" + bancosAtuais().join(", ") + "):", baseConta.banco);
      if (novoBanco === null || bancosAtuais().indexOf(normalizarBanco(novoBanco)) < 0) { alert("Banco fora da lista. Use: " + bancosAtuais().join(", ") + "."); return; }
      guardarComFeedback(sc, { executar: function () {
        enfileirar(Object.assign({ tipo: "conta-pagar-editar", novaDescricao: novaDesc.trim(),
          novoValor: novoValor, novoVencimento: novoVenc.trim(),
          novoBanco: normalizarBanco(novoBanco) }, baseConta));
        desenharFinancas();
      } });
    }
    return;
  }
  const s = ev.target.closest("[data-acao]"); if (!s || !s.value) return;
  const historico = decodeURIComponent(s.dataset.hist), valor = parseFloat(s.dataset.valor);
  const guia = s.dataset.acao, banco = s.dataset.banco || "";
  const base = { guia: guia, banco: banco, historico: historico, valor: valor,
    dataOriginal: s.dataset.data || "", obsOriginal: decodeURIComponent(s.dataset.obs || "") };
  const acao = s.value;
  s.value = "";
  if (acao === "situacao-realizado" || acao === "situacao-previsto") {
    const nova = acao === "situacao-realizado" ? "Realizado" : "Previsto";
    const rot = valor < 0 ? (nova === "Realizado" ? "paga" : "não paga") : (nova === "Realizado" ? "recebida" : "prevista");
    if (!confirm("Marcar " + historico + " (" + reais(Math.abs(valor)) + ") como " + rot + "? É o mesmo lançamento, sem duplicar.")) return;
    guardarComFeedback(s, { executar: function () {
      enfileirar(Object.assign({ tipo: "situacao-transacao", novaSituacao: nova,
        situacaoOriginal: s.dataset.situacao || "" }, base));
      desenharFinancas();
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
    } });
  } else if (acao === "editar") {
    const novoHist = prompt("Descrição:", historico); if (novoHist === null) return;
    const novoValor = parseFloat((prompt("Valor (R$):", Math.abs(valor).toFixed(2).replace(".", ",")) || "").replace(",", "."));
    if (!novoValor || novoValor <= 0) return;
    const novaData = prompt("Data (DD/MM/AAAA):", s.dataset.data || "");
    if (novaData === null) return;
    if (dataSuspeita(novaData) && !confirm("⚠ Confira a data: " + novaData + " (" +
        dataSuspeita(novaData) + "). Guardar assim mesmo?")) return;
    // Um item só: acha a linha, apaga e relança — sem duplicar se algo falhar.
    guardarComFeedback(s, { executar: function () {
      enfileirar(Object.assign({ tipo: "editar-transacao", novoHistorico: novoHist,
        novoValor: valor < 0 ? -novoValor : novoValor, novaData: novaData.trim(),
        data: hojeISO() }, base));
    } });
  } else if (acao === "mover-cartao" || acao.indexOf("mover-banco:") === 0) {
    const destino = acao === "mover-cartao" ? "cartao" : acao.slice("mover-banco:".length);
    if (!confirm("Mover " + historico + " (" + reais(valor) + ") para " +
        (destino === "cartao" ? "o cartão de crédito" : destino) + "?")) return;
    guardarComFeedback(s, { executar: function () {
      enfileirar(Object.assign({ tipo: "mover-transacao", destino: destino, data: hojeISO() }, base));
    } });
  }
});
document.addEventListener("click", function (ev) {
  const fb = ev.target.closest("[data-filtro]");
  if (fb) {
    document.querySelectorAll("[data-filtro]").forEach(function (b) {
      b.classList.remove("filtro-ativo"); b.removeAttribute("aria-pressed");
    });
    fb.classList.add("filtro-ativo"); fb.setAttribute("aria-pressed", "true");
    window.__filtroExtrato = fb.dataset.filtro; desenharFinancas();
    const alvo = fb.dataset.filtro === "cartao" ? "fin-titulo-cartao"
      : bancosConhecidos().indexOf(fb.dataset.filtro) >= 0 ? "fin-extrato-" + fb.dataset.filtro : "fin-extratos-bancos";
    const el = document.getElementById(alvo); if (el) el.scrollIntoView({ behavior: "smooth" });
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
  const bp = ev.target.closest("[data-pagar-conta]");
  if (bp) {
    const descricao = decodeURIComponent(bp.dataset.pagarConta);
    const valor = parseFloat(bp.dataset.valor), banco = bp.dataset.banco;
    if (!confirm("Pagar " + descricao + " (" + reais(valor) + ") pelo " + banco + "?")) return;
    const vencimento = bp.dataset.vencimento || "";
    const obsOriginal = decodeURIComponent(bp.dataset.obs || "");
    if (jaNaFila("conta-pagar-baixa", function (i) { return i.descricao === descricao && centavos(i.valor) === centavos(valor); })) {
      alert("O pagamento dessa conta já está aguardando envio. Não lancei outro débito."); return;
    }
    guardarComFeedback(bp, { executar: function () {
      enfileirar({ tipo: "conta-pagar-baixa", descricao: descricao, banco: banco, valor: valor, data: hojeISO(),
        vencimento: vencimento, obsOriginal: obsOriginal });
    } });
  }
});
/* v.125 — Novo lançamento com menus suspensos: as listas de banco
   acompanham os bancos que ele adiciona/retira; os campos se ajustam
   à escolha (transferência mostra destino e esconde situação; cartão
   explica compra/pagamento). */
function preencherSelectBancos(id, incluirCartao, excluir) {
  const sel = document.getElementById(id);
  if (!sel || typeof sel.innerHTML !== "string") return;
  const atual = sel.value;
  const opcoes = bancosAtuais().filter(function (b) { return b !== excluir; });
  sel.innerHTML = opcoes.map(function (b) {
    return '<option value="' + escHtml(b) + '">🏦 ' + escHtml(b) + "</option>";
  }).join("") + (incluirCartao
    ? '<option value="cartao">💳 Cartão de crédito</option>' : "");
  const valores = opcoes.concat(incluirCartao ? ["cartao"] : []);
  sel.value = valores.indexOf(atual) >= 0 ? atual : (valores[0] || "");
}
function desenharBancosOpcoes() {
  preencherSelectBancos("lanc-onde", true);
  preencherSelectBancos("conta-banco", false);
  const origem = (document.getElementById("lanc-onde") || {}).value;
  preencherSelectBancos("lanc-destino", false, origem === "cartao" ? null : origem);
  const lista = document.getElementById("lista-bancos-opcoes");
  if (lista) {
    lista.innerHTML = bancosAtuais().map(function (b) {
      return '<li class="fin-item"><div class="fin-item-texto">🏦 ' + escHtml(b) +
        '</div><div class="fin-item-acoes fin-acoes-uma">' +
        '<button type="button" data-retirar-banco="' + escHtml(b) +
        '">Retirar da lista</button></div></li>';
    }).join("");
  }
}
function atualizarCampoDestino() {
  const tipo = (document.getElementById("lanc-tipo") || {}).value;
  const onde = (document.getElementById("lanc-onde") || {}).value;
  const campo = document.getElementById("campo-destino");
  if (campo) campo.hidden = tipo !== "transferencia";
  const situacao = document.getElementById("campo-situacao");
  if (situacao) situacao.hidden = tipo === "transferencia" || onde === "cartao";
  const ajuda = document.getElementById("lanc-ajuda");
  if (ajuda) {
    ajuda.textContent = tipo === "transferencia"
      ? "Transferência: sai do banco de origem e entra no de destino, sem contar duas vezes. Vale nos dois sentidos entre os bancos da lista."
      : onde === "cartao"
        ? "No cartão: Saída = compra (aumenta a fatura); Entrada = pagamento ou estorno (diminui a fatura)."
        : tipo === "saida"
          ? "Saída: dinheiro que sai do banco escolhido."
          : "Entrada: dinheiro que entra no banco escolhido.";
  }
  if (tipo === "transferencia") {
    preencherSelectBancos("lanc-destino", false, onde === "cartao" ? null : onde);
  }
}
(document.getElementById("lanc-tipo") || document.createElement("form")).addEventListener("change", atualizarCampoDestino);
(document.getElementById("lanc-onde") || document.createElement("form")).addEventListener("change", function (ev) {
  // O extrato logo abaixo do formulário acompanha o banco escolhido.
  window.__filtroExtrato = ev.target.value;
  desenharFinancas();
  atualizarCampoDestino();
});
(document.getElementById("form-lancamento") || document.createElement("form")).addEventListener("submit", function (ev) {
  ev.preventDefault();
  const tipo = document.getElementById("lanc-tipo").value;
  const onde = (document.getElementById("lanc-onde") || {}).value || "Itaú";
  const valor = parseFloat(document.getElementById("lanc-valor").value.replace(",", "."));
  const historico = (document.getElementById("lanc-historico").value.trim() || "(sem descrição)") +
    " (" + new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) + ")";
  const destino = (document.getElementById("lanc-destino") || {}).value || "";
  const situacaoLanc = (document.getElementById("lanc-situacao") || {}).value || "Realizado";
  const dataLanc = (document.getElementById("lanc-data") || {}).value || hojeISO();
  const descricaoBase = document.getElementById("lanc-historico").value.trim() || "(sem descrição)";
  guardarComFeedback(botaoDoFormulario(ev), {
    executar: function () {
      if (!valor || valor <= 0) { alert("Escreva um valor maior que zero."); return false; }
      if (dataSuspeita(dataLanc) && !confirm("⚠ Confira a data: " + dataBR(dataLanc) +
          " (" + dataSuspeita(dataLanc) + "). Guardar assim mesmo?")) return false;
      const parecido = parecidoLancamento({ onde: onde, valor: valor,
        descricao: descricaoBase, data: dataBR(dataLanc) });
      if (!confirmarParecido(parecido, "este lançamento")) return false;
      const hoje = dataLanc;
      if (tipo === "transferencia") {
        if (onde === "cartao") { alert("Transferência é entre bancos. Escolha o banco de origem em “Onde lançar”."); return false; }
        if (!destino || destino === onde) { alert("Escolha um banco de destino diferente da origem."); return false; }
        enfileirar({ tipo: "transferencia", data: hoje, origem: onde, destino: destino, historico: historico, valor: valor });
      } else if (onde === "cartao") {
        // Cartão: saída = compra (+ na dívida), entrada = pagamento/estorno (−).
        enfileirar({ tipo: "cartao", data: hoje, historico: historico, valor: tipo === "saida" ? valor : -valor });
      } else {
        estado.lancamentos.push({ id: novoId(), data: hoje, banco: onde, historico: historico,
          valor: tipo === "entrada" ? valor : -valor });
        enfileirar({ tipo: "financa", data: hoje, banco: onde, historico: historico, situacao: situacaoLanc,
          valor: tipo === "entrada" ? valor : -valor });
      }
      desenharFinancas();
    },
    limpar: function () {
      document.getElementById("lanc-valor").value = "";
      document.getElementById("lanc-historico").value = "";
    },
    aoSucesso: function () {
      // Só depois de confirmado no aparelho; sincronizar é outra etapa.
      const aviso = document.getElementById("aviso-grande");
      if (aviso) {
        aviso.textContent = "✅ Salvo neste aparelho! ⏳ Sincronizando com o Google…";
        aviso.hidden = false; aviso.classList.add("mostrar");
        setTimeout(function () { aviso.hidden = true; aviso.classList.remove("mostrar"); }, 1800);
      }
    }
  });
});
(document.getElementById("form-conta-pagar") || document.createElement("form")).addEventListener("submit", function (ev) {
  ev.preventDefault();
  const vencimento = document.getElementById("conta-vencimento").value;
  const banco = document.getElementById("conta-banco").value;
  const descricao = document.getElementById("conta-descricao").value.trim();
  const valor = parseFloat(document.getElementById("conta-valor").value.replace(",", "."));
  guardarComFeedback(botaoDoFormulario(ev), {
    executar: function () {
      if (!descricao) { alert("Escreva a descrição da conta."); return false; }
      if (!valor || valor <= 0) { alert("Escreva um valor maior que zero."); return false; }
      if (vencimento && dataSuspeita(vencimento) && !confirm("⚠ Confira o vencimento: " +
          dataBR(vencimento) + " (" + dataSuspeita(vencimento) + "). Guardar assim mesmo?")) return false;
      const parecida = parecidoConta({ banco: banco, valor: valor, descricao: descricao,
        data: dataBR(vencimento || hojeISO()) });
      if (!confirmarParecido(parecida, "esta conta")) return false;
      enfileirar({ tipo: "conta-pagar-nova", data: vencimento || hojeISO(), banco: banco,
        descricao: descricao, historico: descricao, valor: valor });
      desenharFinancas();
    },
    limpar: function () {
      document.getElementById("conta-descricao").value = "";
      document.getElementById("conta-valor").value = "";
    }
  });
});
/* v.125 — botão para adicionar/retirar bancos das listas de escolha.
   Retirar não apaga lançamentos nem histórico. */
(document.getElementById("btn-bancos-lista") || document.createElement("button"))
  .addEventListener("click", function () {
    const painel = document.getElementById("painel-bancos-lista");
    const btn = document.getElementById("btn-bancos-lista");
    if (!painel) return;
    painel.hidden = !painel.hidden;
    if (btn) btn.setAttribute("aria-expanded", painel.hidden ? "false" : "true");
    if (!painel.hidden) desenharBancosOpcoes();
  });
(document.getElementById("btn-adicionar-banco") || document.createElement("button"))
  .addEventListener("click", function () {
    const campo = document.getElementById("novo-banco-nome");
    const nome = campo ? campo.value.trim() : "";
    guardarComFeedback(document.getElementById("btn-adicionar-banco"), {
      sincroniza: false,
      executar: function () {
        const r = adicionarBancoOpcao(nome);
        if (!r.ok) { alert(r.motivo); return false; }
        desenharFinancas();
      },
      limpar: function () { if (campo) campo.value = ""; }
    });
  });
document.addEventListener("click", function (ev) {
  const btn = ev.target.closest ? ev.target.closest("[data-retirar-banco]") : null;
  if (!btn) return;
  const banco = btn.dataset.retirarBanco;
  if (!confirm("Retirar " + banco + " das listas de escolha?\n\n" +
      "Os lançamentos e o histórico desse banco continuam guardados e visíveis.")) return;
  guardarComFeedback(btn, { sincroniza: false, executar: function () {
    const r = retirarBancoOpcao(banco);
    if (!r.ok) { alert(r.motivo); return false; }
    desenharFinancas();
  } });
});
(document.getElementById("form-alertas") || document.createElement("form")).addEventListener("submit", function (ev) {
  ev.preventDefault();
  const pct = parseFloat(document.getElementById("alerta-credito").value.replace(",", "."));
  const saldo = parseFloat(document.getElementById("alerta-saldo").value.replace(",", "."));
  guardarComFeedback(botaoDoFormulario(ev), {
    sucesso: "✓ Alertas salvos neste aparelho. ⏳ Ainda não sincronizados com a planilha — vão na próxima sincronização.",
    executar: function () {
      if (isNaN(pct) || pct < 1 || pct > 100) { alert("Alerta do cartão: escreva um número de 1 a 100."); return false; }
      if (isNaN(saldo) || saldo < 0) { alert("Alerta de saldo: escreva um valor de zero para cima."); return false; }
      const anterior = estado.alertasFin || { creditoPct: 80, saldoBaixo: 50 };
      estado.alertasFin = { creditoPct: pct, saldoBaixo: saldo };
      enfileirar({ tipo: "alerta-config", creditoPct: pct, saldoBaixo: saldo,
        pctAnterior: anterior.creditoPct, saldoAnterior: anterior.saldoBaixo });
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
      scope: "https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/tasks https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/documents https://www.googleapis.com/auth/drive.file",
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
// Linhas da planilha nova. EXTRATO: dados da linha 6. CARTÃO: movimentos
// da linha 14 (fórmulas F14:F1013). CONTAS A PAGAR: dados da linha 6.
// Identificador único por operação gravado na coluna Observações
// (EXTRATO G, CARTÃO C, CONTAS A PAGAR F) como [app:<opId>[-perna]].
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
  const sit = String((l || [])[4] || "").trim();
  return sit === "Substituído" || sit === "Excluído";
}
function indicesComMarcador(linhas, inicio, colObs, marcador, incluirInativas) {
  const achados = [];
  (linhas || []).forEach(function (l, i) {
    if (i >= inicio && (incluirInativas || !linhaInativa(l)) &&
        String((l || [])[colObs] || "").indexOf(marcador) >= 0) achados.push(i);
  });
  return achados;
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
  return (rep && rep.occurrencesChanged) || 0;
}
function trocarCelulaSe(guia, indice, coluna, de, para) {
  return trocarCelulaSeEm(FONTES.financas, guia, indice, coluna, de, para);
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
function descreverLinha(l, cartao) {
  l = l || [];
  if (!l.some(function (c) { return String(c || "").trim(); })) return "(linha vazia)";
  return cartao
    ? (l[0] || "") + " · " + (l[1] || "") + " · " + (l[3] || "") + " · " + reais(Math.abs(valorPlanilha(l[5])))
    : (l[0] || "") + " · " + (l[1] || "") + " · " + (l[2] || "") + " · " + (l[3] || "") + " · " + reais(Math.abs(valorPlanilha(l[5])));
}
function esperar(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
// Dois aparelhos podem ler "não existe" ao mesmo tempo e os dois gravarem.
// Quem grava relê a guia inteira: se o mesmo identificador aparece em mais
// de uma linha, ficam só a primeira e as cópias são limpas. Limpar cópia já
// limpa pelo outro aparelho não faz mal (a linha já está vazia).
async function limparDuplicados(guia, inicio, colObs, marcador, nColunas) {
  const r = await lerPlanilha(FONTES.financas, guia + (nColunas === 6 ? "!A:F" : "!A:G"));
  const achados = indicesComMarcador(r.values || [], inicio, colObs, marcador);
  for (const indice of achados.slice(1)) {
    // Cópia duplicada não é apagada: só sai dos totais (Situação), com
    // troca condicional. Se alguém mexeu nela no trânsito, vira conflito
    // com o conteúdo preservado, em vez de sumir sem aviso.
    const linhaDup = (r.values || [])[indice] || [];
    const para = guia === "CONTAS A PAGAR" ? "Excluído" : "Substituído";
    const trocou = await trocarCelulaSe(guia, indice, 4, celulaTexto(linhaDup[4]), para);
    if (!trocou) throw conflito("uma cópia duplicada mudou na planilha ao mesmo tempo.", {
      planilha: descreverLinha(linhaDup, guia === "CARTÃO"),
      tentativa: "deixar um lançamento só"
    });
    // Cópia conferida e neutralizada: sai de verdade, sem deixar marca.
    const esperadaDup = linhaNormalizada(linhaDup, nColunas);
    esperadaDup[4] = para;
    await apagarLinhaFisica(guia, esperadaDup, null,
      { colObs: colObs, nColunas: nColunas, inicio: inicio, umaDeIguais: true });
  }
  return achados;
}
// Acrescenta pelo servidor (append): dois aparelhos ao mesmo tempo não
// calculam a mesma linha. Confere o updatedRange e relê a linha gravada.
async function acrescentarConferindo(faixaTabela, valores, marcador, colObs, inicio) {
  const r = await acrescentarLinha(FONTES.financas, faixaTabela, valores);
  const faixa = r && r.updates && r.updates.updatedRange;
  const guia = faixaTabela.split("!")[0];
  const nColunas = valores.length;
  // Relê a guia inteira e confere o identificador: se outro aparelho gravou
  // o mesmo lançamento ao mesmo tempo, sobra uma linha só (a primeira).
  const achados = await limparDuplicados(guia, inicio || 0, colObs, marcador, nColunas);
  if (!achados.length) {
    throw new Error("A linha gravada não conferiu (" + (faixa || faixaTabela) +
      "); o item ficou pendente para nova tentativa segura.");
  }
  return achados[0] + 1;
}
function linhaExtrato(item, banco, valorAssinado, marcador) {
  return [dataBR(item.data), banco, item.historico || "",
    valorAssinado >= 0 ? "Entrada" : "Saída", item.situacao === "Previsto" ? "Previsto" : "Realizado", Math.abs(valorAssinado), marcador || ""];
}
function linhaCartao(item, valorAssinado, marcador) {
  // valorAssinado > 0 = compra (aumenta a dívida); < 0 = pagamento/estorno.
  return [dataBR(item.data), item.historico || "", marcador || "",
    valorAssinado >= 0 ? "Compra" : "Pagamento", "Realizado", Math.abs(valorAssinado)];
}
async function gravarExtrato(item, banco, valorAssinado, perna, marcadorPronto) {
  const marcador = marcadorPronto || marcadorOp(item, perna);
  const antes = await lerPlanilha(FONTES.financas, "EXTRATO!A:G");
  if (indicesComMarcador(antes.values || [], 5, 6, marcador).length) {
    await limparDuplicados("EXTRATO", 5, 6, marcador, 7); return; // já entrou
  }
  await acrescentarConferindo("EXTRATO!A5:G", linhaExtrato(item, banco, valorAssinado, marcador), marcador, 6, 5);
}
async function gravarCartao(item, valorAssinado, perna) {
  const marcador = marcadorOp(item, perna);
  const antes = await lerPlanilha(FONTES.financas, "CARTÃO!A:F");
  if (indicesComMarcador(antes.values || [], 12, 2, marcador).length) {
    await limparDuplicados("CARTÃO", 12, 2, marcador, 6); return;
  }
  await acrescentarConferindo("CARTÃO!A12:F", linhaCartao(item, valorAssinado, marcador), marcador, 2, 12);
}
async function enviarLancamentoFinanceiro(item) {
  garantirOpId(item);
  if (item.tipo === "cartao") { await gravarCartao(item, item.valor); return; }
  if (item.tipo === "transferencia") {
    // Duas pernas do MESMO item da fila (opId-saida / opId-entrada):
    // falhar no meio e tentar de novo completa só a perna que falta.
    const rotulo = "Transferência " + item.origem + " → " + item.destino + " — " + item.historico;
    const perna = Object.assign({}, item, { historico: rotulo });
    await gravarExtrato(perna, normalizarBanco(item.origem), -Math.abs(item.valor), "saida");
    await gravarExtrato(perna, normalizarBanco(item.destino), Math.abs(item.valor), "entrada");
    return;
  }
  const banco = normalizarBanco(item.banco) || "Itaú";
  await gravarExtrato(item, banco, item.valor);
}
// Localiza a linha de um lançamento: primeiro pelo identificador nas
// Observações; sem identificador (linha antiga), só aceita se houver
// UMA candidata exata (data + histórico + valor + banco). Mais de uma
// ou nenhuma com divergência = conflito, nada é alterado.
function localizarTransacao(linhas, item) {
  const cartao = item.guia === "CARTÃO" || item.guia === "CARTÃO DE CRÉDITO";
  const inicio = cartao ? 12 : 5;
  const colObs = cartao ? 2 : 6;
  const marcadores = String(item.obsOriginal || "").match(/\[app:[^\]]+\]/g) || [];
  // v.116: linha histórica reativada na planilha (Situação de volta para
  // Realizado) volta a contar e aparece no extrato normalmente. Ela pode
  // dividir o identificador original com a linha nova da edição; nesse
  // caso desempata pelo marcador mais específico e, depois, por
  // descrição+valor+banco+data. Só vira conflito se continuar ambíguo.
  let ambiguo = null;
  for (const marcador of marcadores) {
    const achados = indicesComMarcador(linhas, inicio, colObs, marcador);
    if (achados.length === 1) return { indice: achados[0], marcador: marcador };
    if (achados.length > 1 && !ambiguo) ambiguo = { marcador: marcador, achados: achados };
  }
  if (ambiguo) {
    const compativeis = ambiguo.achados.filter(function (i) {
      const l = linhas[i] || [];
      const hist = cartao ? l[1] : l[2];
      const v = Math.abs(valorPlanilha(l[5])) *
        (String(l[3] || "").trim() === (cartao ? "Pagamento" : "Saída") ? -1 : 1);
      return String(hist || "").trim() === String(item.historico || "").trim() &&
        centavos(v) === centavos(item.valor) &&
        (cartao || !item.banco || normalizarBanco(l[1]) === normalizarBanco(item.banco)) &&
        (!item.dataOriginal || String(l[0] || "").trim() === String(item.dataOriginal).trim());
    });
    if (compativeis.length === 1) return { indice: compativeis[0], marcador: ambiguo.marcador };
    throw conflito("o identificador " + ambiguo.marcador + " aparece em mais de uma linha ativa " +
      "(talvez uma linha antiga tenha sido reativada na planilha).");
  }
  const candidatas = [];
  (linhas || []).forEach(function (l, i) {
    if (i < inicio || linhaInativa(l)) return;
    l = l || [];
    const hist = cartao ? l[1] : l[2];
    if (String(hist || "").trim() !== String(item.historico || "").trim()) return;
    const v = cartao
      ? Math.abs(valorPlanilha(l[5])) * (String(l[3] || "").trim() === "Pagamento" ? -1 : 1)
      : Math.abs(valorPlanilha(l[5])) * (String(l[3] || "").trim() === "Saída" ? -1 : 1);
    if (centavos(v) !== centavos(item.valor)) return;
    if (!cartao && item.banco && normalizarBanco(l[1]) !== normalizarBanco(item.banco)) return;
    if (item.dataOriginal && String(l[0] || "").trim() !== String(item.dataOriginal).trim()) return;
    candidatas.push(i);
  });
  if (candidatas.length === 1) return { indice: candidatas[0], marcador: null };
  if (candidatas.length > 1) {
    throw conflito("há " + candidatas.length + " lançamentos iguais a “" + item.historico +
      "” e nenhum tem identificador; não dá para saber qual é o certo.");
  }
  return { indice: -1, marcador: null };
}
function conferirLinhaAtual(linha, item, cartao) {
  // A planilha manda: se a linha mudou lá depois do pedido, para e avisa.
  const l = linha || [];
  const hist = cartao ? l[1] : l[2];
  const v = cartao
    ? Math.abs(valorPlanilha(l[5])) * (String(l[3] || "").trim() === "Pagamento" ? -1 : 1)
    : Math.abs(valorPlanilha(l[5])) * (String(l[3] || "").trim() === "Saída" ? -1 : 1);
  if (String(hist || "").trim() !== String(item.historico || "").trim() ||
      centavos(v) !== centavos(item.valor) ||
      (!cartao && item.banco && normalizarBanco(l[1]) !== normalizarBanco(item.banco))) {
    throw conflito("“" + item.historico + "” mudou na planilha depois do seu pedido.", {
      planilha: descreverLinha(l, cartao),
      tentativa: (item.tipo === "editar-transacao"
        ? "editar para “" + item.novoHistorico + "” · " + reais(Math.abs(item.novoValor || 0))
        : item.tipo === "mover-transacao"
          ? "mover “" + item.historico + "” · " + reais(Math.abs(item.valor || 0)) +
            " para " + (item.destino === "cartao" ? "o cartão" : item.destino)
          : "excluir “" + item.historico + "” · " + reais(Math.abs(item.valor || 0)))
    });
  }
}
// --- Proteção entre a leitura e a gravação (v.114) ---
// A API do Sheets não tem escrita condicional: ler, conferir e gravar pela
// linha deixava uma janela em que outro aparelho mudava a linha e esta
// gravação sobrescrevia/apagava a mudança sem aviso. Agora: relê a linha
// INTEIRA logo antes, reivindica a linha com marcador temporário nas
// Observações, espera, relê e só grava se nada divergiu. Divergiu = conflito,
// a planilha fica como está e o Júlio decide. Outro aparelho com o app vê a
// reivindicação fresca e espera a próxima sincronização (sem decidir nada);
// reivindicação velha (aparelho caiu no meio) vira conflito para decisão.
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
async function relerLinha(guia, indice, cartao, opts) {
  const ate = (opts && opts.ateColuna) || (cartao ? "F" : "G");
  const relida = await lerPlanilha(FONTES.financas,
    guia + "!A" + (indice + 1) + ":" + ate + (indice + 1));
  return ((relida.values || [])[0]) || [];
}
function tentativaDoItem(item) {
  if (item.tipo === "conta-pagar-editar") return "editar a conta para “" + item.novaDescricao + "” · " + reais(Math.abs(item.novoValor || 0));
  if (item.tipo === "conta-pagar-excluir") return "excluir a conta “" + item.descricao + "” · " + reais(Math.abs(item.valor || 0));
  if (item.tipo === "remover-linha-historica") return "remover a linha antiga “" + item.descricao + "”";
  return item.tipo === "editar-transacao"
    ? "editar para “" + item.novoHistorico + "” · " + reais(Math.abs(item.novoValor || 0))
    : item.tipo === "mover-transacao"
      ? "mover “" + item.historico + "” · " + reais(Math.abs(item.valor || 0)) +
        " para " + (item.destino === "cartao" ? "o cartão" : item.destino)
      : "excluir “" + item.historico + "” · " + reais(Math.abs(item.valor || 0));
}
// Devolve { base, comMarcador }: linha-base (sem reivindicação) e a linha
// como ficou reivindicada, para a releitura colada na gravação final.
async function reivindicarLinha(guia, indice, cartao, snapshot, item, opts) {
  const nColunas = (opts && opts.nColunas) || (cartao ? 6 : 7);
  const colObs = opts && opts.colObs !== undefined ? opts.colObs : (cartao ? 2 : 6);
  const base = linhaNormalizada(snapshot, nColunas);
  base[colObs] = obsSemReivindicacao(base[colObs], true, item); // minha reivindicação antiga não conta
  const alheias = reivindicacoesNaObs(base[colObs]);
  if (alheias.length) {
    const quando = Number((alheias[0].match(/:(\d+)\]$/) || [])[1] || 0);
    // Relogio do outro aparelho muito adiantado: nao da para confiar na
    // idade da reivindicacao; preserva e pede decisao em vez de esperar
    // para sempre ou sobrescrever.
    if (quando && Date.now() - quando >= 0 && Date.now() - quando < 120000) {
      throw new Error("Outro aparelho está mexendo em “" + item.historico +
        "” agora; o item ficou pendente para a próxima sincronização.");
    }
    throw conflito("ficou uma reivindicação antiga na linha de “" + item.historico + "”.", {
      planilha: descreverLinha(base, cartao), tentativa: tentativaDoItem(item)
    });
  }
  // 1) Relê logo antes: mudou desde a leitura da guia = conflito, nada gravado.
  const atual = await relerLinha(guia, indice, cartao, opts);
  const atualLimpa = linhaNormalizada(atual, nColunas);
  atualLimpa[colObs] = obsSemReivindicacao(atualLimpa[colObs], true, item);
  if (!linhasIguais(atualLimpa, base, nColunas)) {
    throw conflito("“" + item.historico + "” mudou na planilha entre a leitura e a gravação.", {
      planilha: descreverLinha(atual, cartao), tentativa: tentativaDoItem(item)
    });
  }
  // 2) Reivindica: troca CONDICIONAL só da célula de Observações. Gravar a
  // linha inteira aqui sobrescreveria uma edição manual feita enquanto o
  // pedido viajava; com a troca condicional, se as Observações mudaram,
  // nada é gravado e vira conflito com o conteúdo preservado.
  const reivindicacao = marcadorReivindicacao(item);
  const comMarcador = base.slice();
  comMarcador[colObs] = obsComMarcador(base[colObs], reivindicacao);
  const reivindicou = await trocarCelulaSe(guia, indice, colObs, base[colObs], comMarcador[colObs]);
  if (!reivindicou) {
    const agora = await relerLinha(guia, indice, cartao, opts);
    throw conflito("“" + item.historico + "” mudou na planilha no instante da gravação.", {
      planilha: descreverLinha(agora, cartao), tentativa: tentativaDoItem(item)
    });
  }
  // 3) Espera e relê: outro aparelho mexeu durante a reivindicação = conflito.
  await esperar(600);
  const depois = await relerLinha(guia, indice, cartao, opts);
  if (!linhasIguais(depois, comMarcador, nColunas)) {
    // Tira só o meu marcador, se ele ainda estiver lá, sem tocar no resto.
    const depoisLimpa = linhaNormalizada(depois, nColunas);
    if (depoisLimpa[colObs].indexOf(reivindicacao) >= 0) {
      try {
        await trocarCelulaSe(guia, indice, colObs, depoisLimpa[colObs],
          obsSemReivindicacao(depoisLimpa[colObs], true, item));
      } catch (e) { /* o conflito abaixo é o que importa */ }
    }
    throw conflito("outro aparelho mexeu em “" + item.historico + "” ao mesmo tempo.", {
      planilha: descreverLinha(depois, cartao), tentativa: tentativaDoItem(item)
    });
  }
  return { base: base, comMarcador: comMarcador, reivindicacao: reivindicacao };
}
// Releitura COLADA na gravação final: encolhe a janela residual para o
// tempo de trânsito do pedido de gravação. Se uma edição manual na
// planilha caiu depois da reconferência da reivindicação, ela aparece
// aqui e vira conflito preservado, em vez de ser sobrescrita/apagada.
async function conferirColadoAntesFinal(guia, indice, cartao, reivindicada, item, opts) {
  const nColunas = (opts && opts.nColunas) || (cartao ? 6 : 7);
  const colObs = opts && opts.colObs !== undefined ? opts.colObs : (cartao ? 2 : 6);
  const atual = await relerLinha(guia, indice, cartao, opts);
  if (linhasIguais(atual, reivindicada.comMarcador, nColunas)) return;
  const limpa = linhaNormalizada(atual, nColunas);
  if (limpa[colObs].indexOf(reivindicada.reivindicacao) >= 0) {
    try {
      await trocarCelulaSe(guia, indice, colObs, limpa[colObs],
        obsSemReivindicacao(limpa[colObs], true, item));
    } catch (e) { /* o conflito abaixo é o que importa */ }
  }
  throw conflito("“" + item.historico + "” mudou na planilha no instante da gravação.", {
    planilha: descreverLinha(atual, cartao), tentativa: tentativaDoItem(item)
  });
}
// --- v.115: nada é apagado nem sobrescrito (detecção + recuperação) ---
// A janela residual da v.114 era: edição manual caindo enquanto o pedido
// de gravação viajava era sobrescrita/apagada sem o app nunca ver. Não há
// como detectar depois uma edição que nunca foi observada — então a
// gravação deixou de ser destrutiva:
// - Editar: grava a linha NOVA (append) e neutraliza a antiga mudando só
//   a Situação para "Substituído" (fora dos totais: as fórmulas somam só
//   "Realizado", conferido nas fórmulas da planilha em 30/12/2026).
// - Excluir/mover: a linha antiga fica, com Situação "Excluído".
// - A troca de Situação é CONDICIONAL (trocarCelulaSe): se a célula mudou
//   no trânsito, nada é sobrescrito.
// - Depois, o app relê a linha antiga e compara célula a célula com a
//   cópia que ele tinha: qualquer edição manual que caiu no meio aparece
//   aqui, preservada na linha antiga, e vira conflito para o Júlio decidir
//   (Manter a planilha desfaz a neutralização; Aplicar o meu mantém).
// A linha antiga fica visível na planilha como histórico, marcada
// Substituído/Excluído, e some do extrato do app.
async function conferirLinhaAntiga(guia, indice, cartao, esperada, item, recuperacao, opts) {
  const nColunas = (opts && opts.nColunas) || (cartao ? 6 : 7);
  const colObs = opts && opts.colObs !== undefined ? opts.colObs : (cartao ? 2 : 6);
  const divergiuDe = function (atual) {
    return atual.some(function (c, i) {
      return i !== 4 && c !== celulaTexto(esperada[i]);
    }) || !linhaInativa(atual);
  };
  const lancarConflito = async function (atual) {
    // Tira só o meu marcador de reivindicação, se ainda estiver lá, com
    // troca condicional: observação manual nunca é sobrescrita.
    if (atual[colObs].indexOf("[app:reivindicacao:" + garantirOpId(item) + ":") >= 0) {
      try {
        await trocarCelulaSe(guia, indice, colObs, atual[colObs],
          obsSemReivindicacao(atual[colObs], true, item));
      } catch (e) { /* o conflito abaixo é o que importa */ }
    }
    throw conflito("“" + item.historico + "” foi mexido na planilha ao mesmo tempo; " +
      "o conteúdo de lá ficou preservado na linha antiga, marcada " +
      (celulaTexto(atual[4]) || "sem situação") + ".", {
      planilha: descreverLinha(atual, cartao),
      tentativa: tentativaDoItem(item),
      recuperacao: recuperacao || null
    });
  };
  for (let vez = 0; vez < 2; vez++) {
    if (vez) await esperar(600);
    const atual = linhaNormalizada(await relerLinha(guia, indice, cartao, opts), nColunas);
    if (divergiuDe(atual)) await lancarConflito(atual);
  }
  // Sem divergência: limpa o marcador de reivindicação da linha antiga
  // (troca condicional) e confere uma última vez.
  const obsEsperada = celulaTexto(esperada[colObs]);
  const obsLimpa = obsSemReivindicacao(obsEsperada, true, item);
  if (obsLimpa !== obsEsperada) {
    const trocou = await trocarCelulaSe(guia, indice, colObs, obsEsperada, obsLimpa);
    const atual = linhaNormalizada(await relerLinha(guia, indice, cartao, opts), nColunas);
    const esperadaLimpa = esperada.slice(); esperadaLimpa[colObs] = obsLimpa;
    const divergiu = atual.some(function (c, i) {
      return i !== 4 && c !== celulaTexto(esperadaLimpa[i]);
    }) || !linhaInativa(atual);
    if (!trocou || divergiu) await lancarConflito(atual);
  }
}
async function neutralizarLinha(guia, indice, cartao, situacaoBase, para, item, recuperacao) {
  const trocou = await trocarCelulaSe(guia, indice, 4, situacaoBase, para);
  if (trocou) return;
  const atual = await relerLinha(guia, indice, cartao);
  if (celulaTexto(atual[4]) === para) return; // outro aparelho já neutralizou
  throw conflito("a Situação de “" + item.historico + "” mudou na planilha no instante da gravação.", {
    planilha: descreverLinha(atual, cartao),
    tentativa: tentativaDoItem(item),
    recuperacao: recuperacao || null
  });
}
/* ---------- v.118: remover a linha de verdade ----------
   Pedido do Júlio: excluir não deixa só a palavra "Excluído". O caminho
   seguro continua sendo o da v.115 até o fim — reivindicar, conferir a
   linha inteira, neutralizar com troca condicional e reconferir (edição
   manual no meio vira conflito com a linha preservada). Só DEPOIS disso
   a linha já neutralizada e conferida é removida fisicamente:
   relê a guia inteira, acha a linha EXATA (célula a célula, com o
   identificador nas Observações), remove só ela e relê confirmando que
   sumiu. Janela residual honesta: entre essa última leitura e a remoção
   (trânsito de um pedido), uma edição manual direta na planilha nessa
   mesma linha, ou a remoção de outra linha acima dela por fora do app,
   ainda poderia ser atingida — a API do Sheets não tem remoção
   condicional. Outro aparelho com o app não faz isso: ele vê a
   reivindicação e espera. */
async function apagarLinhaFisica(guia, esperada, item, opts) {
  opts = opts || {};
  const nColunas = opts.nColunas || esperada.length;
  const colObs = opts.colObs !== undefined ? opts.colObs : nColunas - 1;
  const inicio = opts.inicio || 0;
  const faixa = guia + (nColunas === 6 ? "!A:F" : "!A:G");
  const alvo = linhaNormalizada(esperada, nColunas);
  const r = await lerPlanilha(FONTES.financas, faixa);
  const linhas = r.values || [];
  const iguais = [];
  linhas.forEach(function (l, i) {
    if (i >= inicio && linhasIguais(l, alvo, nColunas)) iguais.push(i);
  });
  if (!iguais.length) {
    if (item && item._tentouApagarFisico) return true; // retry: já saiu
    throw conflito("a linha que seria removida mudou na planilha; não removi nada.", {
      planilha: "(a linha conferida não está mais lá do mesmo jeito)",
      tentativa: item ? tentativaDoItem(item) : "remover a linha"
    });
  }
  if (iguais.length > 1 && !opts.umaDeIguais) {
    throw conflito("há " + iguais.length + " linhas idênticas e não dá para saber qual remover; não removi nada.", {
      planilha: descreverLinha(linhas[iguais[0]], guia === "CARTÃO"),
      tentativa: item ? tentativaDoItem(item) : "remover a linha"
    });
  }
  const indice = iguais[iguais.length - 1];
  if (!opts.permitirAtiva && !linhaInativa(linhas[indice])) {
    throw conflito("a linha voltou a valer na planilha; não removi nada.", {
      planilha: descreverLinha(linhas[indice], guia === "CARTÃO"),
      tentativa: item ? tentativaDoItem(item) : "remover a linha"
    });
  }
  if (item) { item._tentouApagarFisico = true; try { salvar(); } catch (e) {} }
  const sheetId = await sheetIdDaGuia(guia);
  await chamarGoogle("https://sheets.googleapis.com/v4/spreadsheets/" +
    FONTES.financas + ":batchUpdate", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requests: [{ deleteDimension: { range: {
      sheetId: sheetId, dimension: "ROWS",
      startIndex: indice, endIndex: indice + 1 } } }] })
  });
  const depois = await lerPlanilha(FONTES.financas, faixa);
  const restantes = (depois.values || []).filter(function (l, i) {
    return i >= inicio && linhasIguais(l, alvo, nColunas);
  }).length;
  const esperadoRestante = opts.umaDeIguais ? iguais.length - 1 : 0;
  if (restantes !== esperadoRestante) {
    throw conflito("a remoção não conferiu na releitura; confira a planilha antes de decidir.", {
      planilha: restantes + " linha(s) igual(is) ainda lá",
      tentativa: item ? tentativaDoItem(item) : "remover a linha"
    });
  }
  return true;
}
// "Aplicar o meu" depois de conflito: se a linha antiga tem conteúdo
// manual divergente do pedido original, ela NÃO é removida fisicamente —
// fica marcada Substituído/Excluído, preservada, e aparece nas linhas
// antigas para o Júlio decidir com backup + confirmação.
function linhaConfereOriginal(linha, item, cartao) {
  try { conferirLinhaAtual(linha, item, cartao); return true; } catch (e) { return false; }
}
function esperadaNeutralizada(esperada, colObs, para, item) {
  const saida = esperada.slice();
  saida[4] = para;
  saida[colObs] = obsSemReivindicacao(saida[colObs], true, item);
  return saida;
}
async function excluirTransacao(item) {
  garantirOpId(item);
  const cartao = item.guia === "CARTÃO" || item.guia === "CARTÃO DE CRÉDITO";
  const guia = cartao ? "CARTÃO" : "EXTRATO";
  const colObs = cartao ? 2 : 6;
  const r = await lerPlanilha(FONTES.financas, guia + (cartao ? "!A:F" : "!A:G"));
  const linhas = r.values || [];
  const loc = localizarTransacao(linhas, item);
  if (loc.indice < 0) {
    // Retry depois de neutralizar (ou decisão anterior): se a linha antiga
    // marcada Excluído ainda está lá, completa removendo de verdade.
    const marcadores = String(item.obsOriginal || "").match(/\[app:[^\]]+\]/g) || [];
    for (const m of marcadores) {
      const inativas = indicesComMarcador(linhas, cartao ? 12 : 5, colObs, m, true)
        .filter(function (i) { return linhaInativa(linhas[i]); });
      for (const i of inativas) {
        if (!linhaConfereOriginal(linhas[i], item, cartao)) continue; // manual preservado
        await apagarLinhaFisica(guia, linhaNormalizada(linhas[i], cartao ? 6 : 7), item,
          { colObs: colObs, nColunas: cartao ? 6 : 7, inicio: cartao ? 12 : 5, umaDeIguais: true });
      }
      if (inativas.length) return true;
    }
    return item._tentouApagarFisico ? true : false;
  }
  let reivindicada = null;
  if (!item.forcar) {
    conferirLinhaAtual(linhas[loc.indice], item, cartao);
    reivindicada = await reivindicarLinha(guia, loc.indice, cartao, linhas[loc.indice], item);
    await conferirColadoAntesFinal(guia, loc.indice, cartao, reivindicada, item);
  }
  const esperada = reivindicada ? reivindicada.comMarcador
    : linhaNormalizada(linhas[loc.indice], cartao ? 6 : 7);
  const situacaoBase = celulaTexto(esperada[4]);
  const recuperacao = { guia: guia, marcador: loc.marcador, historico: item.historico,
    situacaoOriginal: situacaoBase || "Realizado",
    neutralizar: item._destinoMarcador
      ? { guia: item._destinoGuia, marcador: item._destinoMarcador } : null };
  await neutralizarLinha(guia, loc.indice, cartao, situacaoBase, "Excluído", item, recuperacao);
  await conferirLinhaAntiga(guia, loc.indice, cartao, esperada, item, recuperacao);
  // Conferida e sem divergência: agora a linha sai de verdade. Se foi
  // "Aplicar o meu" por cima de conteúdo manual, a linha antiga fica
  // preservada marcada Excluído (decisão dele depois, com backup).
  if (linhaConfereOriginal(esperada, item, cartao)) {
    await apagarLinhaFisica(guia, esperadaNeutralizada(esperada, colObs, "Excluído", item), item,
      { colObs: colObs, nColunas: cartao ? 6 : 7, inicio: cartao ? 12 : 5 });
  }
  return true;
}
async function editarTransacao(item) {
  garantirOpId(item);
  const cartao = item.guia === "CARTÃO" || item.guia === "CARTÃO DE CRÉDITO";
  const guia = cartao ? "CARTÃO" : "EXTRATO";
  const colObs = cartao ? 2 : 6;
  const inicio = cartao ? 12 : 5;
  const marcador = marcadorOp(item, "edicao");
  const r = await lerPlanilha(FONTES.financas, guia + (cartao ? "!A:F" : "!A:G"));
  const linhas = r.values || [];
  const jaEditada = indicesComMarcador(linhas, inicio, colObs, marcador);
  if (jaEditada.length > 1) throw conflito("o identificador da edição aparece em mais de uma linha.");
  if (jaEditada.length === 1) {
    const l = linhas[jaEditada[0]] || [];
    const hist = cartao ? l[1] : l[2];
    if (String(hist || "").trim() !== String(item.novoHistorico || "").trim() && !item.forcar) {
      throw conflito("a linha editada mudou na planilha depois da edição.", {
        planilha: descreverLinha(l, cartao),
        tentativa: "editar para “" + item.novoHistorico + "” · " + reais(Math.abs(item.novoValor || 0))
      });
    }
  }
  // Linha antiga ativa: pelo marcador original (sem contar a linha nova,
  // que também carrega o marcador original nas Observações).
  let loc = { indice: -1, marcador: null };
  const marcadores = String(item.obsOriginal || "").match(/\[app:[^\]]+\]/g) || [];
  for (const m of marcadores) {
    const achados = indicesComMarcador(linhas, inicio, colObs, m)
      .filter(function (i) { return jaEditada.indexOf(i) < 0; });
    if (achados.length === 1) { loc = { indice: achados[0], marcador: m }; break; }
    if (achados.length > 1) throw conflito("o identificador " + m + " aparece em mais de uma linha.");
  }
  if (loc.indice < 0 && !jaEditada.length) {
    loc = localizarTransacao(linhas, item);
  }
  if (loc.indice < 0) {
    if (jaEditada.length === 1) {
      // Retry: nova ativa; se a antiga marcada Substituído ainda está lá,
      // completa removendo de verdade.
      for (const m of marcadores) {
        const inativas = indicesComMarcador(linhas, inicio, colObs, m, true)
          .filter(function (i) { return linhaInativa(linhas[i]) && jaEditada.indexOf(i) < 0; });
        for (const i of inativas) {
          if (!linhaConfereOriginal(linhas[i], item, cartao)) continue; // manual preservado
          await apagarLinhaFisica(guia, linhaNormalizada(linhas[i], cartao ? 6 : 7), item,
            { colObs: colObs, nColunas: cartao ? 6 : 7, inicio: inicio, umaDeIguais: true });
        }
      }
      return;
    }
    throw conflito("“" + item.historico + "” não está mais na planilha.", {
      planilha: "(o lançamento não está mais lá)",
      tentativa: "editar para “" + item.novoHistorico + "” · " + reais(Math.abs(item.novoValor || 0))
    });
  }
  let reivindicada = null;
  if (!item.forcar) {
    conferirLinhaAtual(linhas[loc.indice], item, cartao);
    reivindicada = await reivindicarLinha(guia, loc.indice, cartao, linhas[loc.indice], item);
    await conferirColadoAntesFinal(guia, loc.indice, cartao, reivindicada, item);
  }
  const base = reivindicada ? reivindicada.base
    : linhaNormalizada(linhas[loc.indice], cartao ? 6 : 7);
  const esperada = reivindicada ? reivindicada.comMarcador : base;
  const situacaoBase = celulaTexto(base[4]);
  const recuperacao = { guia: guia, marcador: loc.marcador, historico: item.historico,
    situacaoOriginal: situacaoBase || "Realizado",
    neutralizar: { guia: guia, marcador: marcador } };
  if (!jaEditada.length) {
    // Linha nova primeiro (append, nunca sobrescreve): se cair no meio, a
    // nova tentativa reconhece o marcador e só neutraliza a antiga.
    const obsNova = obsComMarcador(obsSemReivindicacao(base[colObs], false, item), marcador);
    const dataNova = item.novaData || base[0] || dataBR(item.data);
    const nova = cartao
      ? [dataNova, item.novoHistorico, obsNova,
         item.novoValor >= 0 ? "Compra" : "Pagamento", situacaoBase || "Realizado",
         Math.abs(item.novoValor)]
      : [dataNova, normalizarBanco(item.novoBanco) || base[1], item.novoHistorico,
         item.novoValor >= 0 ? "Entrada" : "Saída", situacaoBase || "Realizado",
         Math.abs(item.novoValor), obsNova];
    await acrescentarConferindo(guia + (cartao ? "!A12:F" : "!A5:G"), nova, marcador, colObs, inicio);
  }
  await neutralizarLinha(guia, loc.indice, cartao, situacaoBase, "Substituído", item, recuperacao);
  await conferirLinhaAntiga(guia, loc.indice, cartao, esperada, item, recuperacao);
  if (linhaConfereOriginal(base, item, cartao)) {
    await apagarLinhaFisica(guia, esperadaNeutralizada(esperada, colObs, "Substituído", item), item,
      { colObs: colObs, nColunas: cartao ? 6 : 7, inicio: inicio });
  }
}
// Decisão "Manter a planilha" depois de um conflito v.115: reativa a linha
// antiga (com o conteúdo manual preservado) e neutraliza a linha que o app
// tinha gravado (edição/mover). Só trocas condicionais de Situação: se algo
// mudou de novo no meio, para e avisa, sem sobrescrever nada.
async function restaurarTransacao(item) {
  const cartao = item.guia === "CARTÃO";
  const colObs = cartao ? 2 : 6;
  const inicio = cartao ? 12 : 5;
  const r = await lerPlanilha(FONTES.financas, item.guia + (cartao ? "!A:F" : "!A:G"));
  const linhas = r.values || [];
  let indice = -1;
  if (item.marcador) {
    const achados = indicesComMarcador(linhas, inicio, colObs, item.marcador, true)
      .filter(function (i) { return linhaInativa(linhas[i]); });
    if (achados.length === 1) indice = achados[0];
    else if (achados.length > 1) throw conflito("há mais de uma linha antiga com o mesmo identificador.");
  }
  if (indice < 0) {
    const candidatas = [];
    linhas.forEach(function (l, i) {
      if (i >= inicio && linhaInativa(l) &&
          String((cartao ? l[1] : l[2]) || "").trim() === String(item.historico || "").trim()) {
        candidatas.push(i);
      }
    });
    if (candidatas.length === 1) indice = candidatas[0];
  }
  if (indice >= 0) {
    const atual = celulaTexto((linhas[indice] || [])[4]);
    const trocou = await trocarCelulaSe(item.guia, indice, 4, atual,
      item.situacaoOriginal || "Realizado");
    if (!trocou) {
      const agora = await relerLinha(item.guia, indice, cartao);
      if (celulaTexto(agora[4]) !== (item.situacaoOriginal || "Realizado")) {
        throw conflito("a linha antiga mudou de novo na planilha; não mexi em nada.", {
          planilha: descreverLinha(agora, cartao), tentativa: "manter o que está na planilha"
        });
      }
    }
  }
  if (item.neutralizar && item.neutralizar.marcador) {
    const guiaN = item.neutralizar.guia;
    const cartaoN = guiaN === "CARTÃO";
    const rN = guiaN === item.guia ? r
      : await lerPlanilha(FONTES.financas, guiaN + (cartaoN ? "!A:F" : "!A:G"));
    const linhasN = rN.values || [];
    const achadosN = indicesComMarcador(linhasN, cartaoN ? 12 : 5, cartaoN ? 2 : 6,
      item.neutralizar.marcador);
    for (const iN of achadosN) {
      const atualN = celulaTexto((linhasN[iN] || [])[4]);
      const trocouN = await trocarCelulaSe(guiaN, iN, 4, atualN, "Substituído");
      if (!trocouN) {
        const agoraN = await relerLinha(guiaN, iN, cartaoN);
        if (!linhaInativa(agoraN)) {
          throw conflito("a linha gravada pelo app mudou na planilha; não mexi nela.", {
            planilha: descreverLinha(agoraN, cartaoN), tentativa: "manter o que está na planilha"
          });
        }
      }
      const esperadaN = linhaNormalizada(linhasN[iN], cartaoN ? 6 : 7);
      esperadaN[4] = "Substituído";
      await apagarLinhaFisica(guiaN, esperadaN, item,
        { colObs: cartaoN ? 2 : 6, nColunas: cartaoN ? 6 : 7,
          inicio: cartaoN ? 12 : 5, umaDeIguais: true });
    }
  }
}
async function moverTransacao(item) {
  garantirOpId(item);
  const cartao = item.guia === "CARTÃO" || item.guia === "CARTÃO DE CRÉDITO";
  // 1) Destino primeiro, com identificador derivado: retry não duplica.
  if (item.destino === "cartao") {
    await gravarCartao({ opId: item.opId, data: item.data, historico: item.historico },
      item.valor < 0 ? Math.abs(item.valor) : -Math.abs(item.valor), "destino");
  } else {
    const v = cartao
      ? (item.valor > 0 ? -Math.abs(item.valor) : Math.abs(item.valor))
      : item.valor;
    await gravarExtrato({ opId: item.opId, data: item.data, historico: item.historico },
      normalizarBanco(item.destino) || "Itaú", v, "destino");
  }
  // 2) Só depois neutraliza a origem (pelo identificador, com conferência).
  // Se a origem já sumiu, o destino já está lá: nada a refazer.
  item._destinoGuia = item.destino === "cartao" ? "CARTÃO" : "EXTRATO";
  item._destinoMarcador = marcadorOp(item, "destino");
  await excluirTransacao(item);
}
async function enviarContaPagarNova(item) {
  garantirOpId(item);
  await gravarExtrato({ opId: item.opId, data: item.data, historico: item.descricao, situacao: "Previsto" },
    normalizarBanco(item.banco) || "Itaú", -Math.abs(item.valor));
}
function localizarConta(linhas, item) {
  const marcadores = String(item.obsOriginal || "").match(/\[app:[^\]]+\]/g) || [];
  for (const marcador of marcadores) {
    const achados = indicesComMarcador(linhas, 5, 5, marcador);
    if (achados.length === 1) return achados[0];
    if (achados.length > 1) throw conflito("o identificador da conta aparece em mais de uma linha.");
  }
  const candidatas = [];
  (linhas || []).forEach(function (l, i) {
    if (i < 5 || linhaInativa(l)) return;
    l = l || [];
    if (String(l[2] || "").trim() !== String(item.descricao || "").trim()) return;
    if (centavos(valorPlanilha(l[3])) !== centavos(item.valor)) return;
    if (item.banco && normalizarBanco(l[1]) && normalizarBanco(l[1]) !== normalizarBanco(item.banco)) return;
    if (item.vencimento && String(l[0] || "").trim() !== String(item.vencimento).trim()) return;
    candidatas.push(i);
  });
  if (candidatas.length === 1) return candidatas[0];
  if (candidatas.length > 1) {
    throw conflito("há " + candidatas.length + " contas iguais a “" + item.descricao +
      "” e nenhuma tem identificador; não dá para saber qual pagar.");
  }
  return -1;
}
// Identidade da CONTA (não do pedido): celular e notebook geram o mesmo
// marcador de débito/baixa para a mesma conta, então pagar nos dois ao
// mesmo tempo gera um débito só. Conta antiga sem marcador usa um resumo
// de descrição+valor+vencimento+banco.
function identidadeConta(item) {
  const m = String(item.obsOriginal || "").match(/\[app:([^\]]+)\]/);
  if (m) return m[1];
  const base = [item.descricao || "", centavos(item.valor), item.vencimento || "",
    normalizarBanco(item.banco) || item.banco || ""].join("|");
  let h = 0;
  for (let i = 0; i < base.length; i++) h = ((h * 31) + base.charCodeAt(i)) >>> 0;
  return "conta-" + h.toString(36);
}
async function baixarContaPagar(item) {
  // Mesmo lançamento no extrato: só troca Previsto -> Realizado.
  return trocarSituacaoTransacao(Object.assign({}, item, {
    guia: "EXTRATO", historico: item.descricao, valor: -Math.abs(item.valor),
    dataOriginal: item.vencimento, novaSituacao: "Realizado", situacaoOriginal: "Previsto" }));
}
async function trocarSituacaoTransacao(item) {
  garantirOpId(item);
  const r = await lerPlanilha(FONTES.financas, "EXTRATO!A:G");
  const linhas = r.values || [];
  const loc = localizarTransacao(linhas, item);
  if (loc.indice < 0) throw conflito("\u201c" + item.historico + "\u201d não está mais no extrato.");
  const linha = linhas[loc.indice] || [];
  const atual = celulaTexto(linha[4]);
  if (atual === item.novaSituacao) return; // retry/simultâneo: já feito, sem duplicar
  if (item.situacaoOriginal && atual !== item.situacaoOriginal && !item.forcar) {
    throw conflito("a situação de \u201c" + item.historico + "\u201d mudou na planilha (está " + atual + ").", {
      planilha: descreverLinha(linha, false), tentativa: "marcar como " + item.novaSituacao });
  }
  conferirLinhaAtual(linha, item, false);
  const trocou = await trocarCelulaSe("EXTRATO", loc.indice, 4, atual, item.novaSituacao);
  if (!trocou) {
    const agora = await relerLinha("EXTRATO", loc.indice, false);
    if (celulaTexto(agora[4]) !== item.novaSituacao) {
      throw conflito("a situação mudou no instante da gravação; nada foi sobrescrito.", {
        planilha: descreverLinha(agora, false), tentativa: "marcar como " + item.novaSituacao });
    }
  }
}

/* ---------- v.118: editar/excluir conta e remover linha antiga ---------- */
const OPTS_CONTAS = { colObs: 5, nColunas: 6, inicio: 5, ateColuna: "F" };
function conferirContaAtual(linha, item) {
  const l = linha || [];
  if (String(l[2] || "").trim() !== String(item.descricao || "").trim() ||
      centavos(valorPlanilha(l[3])) !== centavos(item.valor) ||
      (item.banco && normalizarBanco(l[1]) && normalizarBanco(l[1]) !== normalizarBanco(item.banco)) ||
      (item.vencimento && String(l[0] || "").trim() !== String(item.vencimento).trim())) {
    throw conflito("a conta “" + item.descricao + "” mudou na planilha depois do seu pedido.", {
      planilha: (l[0] || "") + " · " + (l[2] || "") + " · " + reais(Math.abs(valorPlanilha(l[3]))),
      tentativa: tentativaDoItem(item)
    });
  }
}
async function editarContaPagar(item) {
  return editarTransacao({ guia: "EXTRATO", banco: item.banco, historico: item.descricao,
    valor: -Math.abs(item.valor), dataOriginal: item.vencimento, obsOriginal: item.obsOriginal,
    novoHistorico: item.novaDescricao, novoValor: -Math.abs(item.novoValor),
    novoBanco: item.novoBanco,
    novaData: item.novoVencimento, data: hojeISO(), opId: item.opId, id: item.id, forcar: item.forcar });
}
async function excluirContaPagar(item) {
  // Conta já paga (Realizado no extrato) é histórico: excluir a conta não
  // pode apagar o débito. Proteção que existia no modelo da guia CONTAS
  // A PAGAR e se perdeu na migração para Previsto no extrato (v.122).
  if (!item.forcar) {
    const r = await lerPlanilha(FONTES.financas, "EXTRATO!A:G");
    const linhas = r.values || [];
    const loc = localizarTransacao(linhas, { guia: "EXTRATO", banco: item.banco,
      historico: item.descricao, valor: -Math.abs(item.valor),
      dataOriginal: item.vencimento, obsOriginal: item.obsOriginal });
    if (loc.indice >= 0 && celulaTexto((linhas[loc.indice] || [])[4]) === "Realizado") {
      throw conflito("a conta “" + item.descricao + "” já está paga (Realizado no extrato); " +
        "excluir a conta apagaria o débito do histórico.", {
        planilha: descreverLinha(linhas[loc.indice], false),
        tentativa: tentativaDoItem(item)
      });
    }
  }
  return excluirTransacao({ guia: "EXTRATO", banco: item.banco, historico: item.descricao,
    valor: -Math.abs(item.valor), dataOriginal: item.vencimento, obsOriginal: item.obsOriginal,
    opId: item.opId, id: item.id, forcar: item.forcar });
}
// Linha antiga já marcada Excluído/Substituído (ex.: o aluguel de R$ 450):
// só entra aqui depois de backup + confirmação do Júlio no app.
async function removerLinhaHistorica(item) {
  garantirOpId(item);
  item.historico = item.descricao;
  const guia = item.guia;
  const cartao = guia === "CARTÃO";
  const opts = guia === "CONTAS A PAGAR" ? OPTS_CONTAS
    : { colObs: cartao ? 2 : 6, nColunas: cartao ? 6 : 7,
        inicio: cartao ? 12 : 5, ateColuna: cartao ? "F" : "G" };
  const r = await lerPlanilha(FONTES.financas, guia + (opts.nColunas === 6 ? "!A:F" : "!A:G"));
  const linhas = r.values || [];
  const marcadores = String(item.obsOriginal || "").match(/\[app:[^\]]+\]/g) || [];
  let candidatas = [];
  for (const m of marcadores) {
    candidatas = indicesComMarcador(linhas, opts.inicio, opts.colObs, m, true)
      .filter(function (i) { return linhaInativa(linhas[i]); });
    if (candidatas.length) break;
  }
  if (!candidatas.length) {
    // Sem marcador que case: procura pela descrição + valor (+ banco),
    // tolerando formato de data/situação diferente do que foi mostrado
    // na tela. Exigir data e situação idênticas fazia a linha "não ser
    // achada" e o pedido sumia da fila sem remover nada (30/12/2026).
    const normDesc = function (t) {
      return String(t || "").trim().toLowerCase().replace(/\s+/g, " ");
    };
    const normData = function (t) {
      const m = String(t || "").trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
      if (m) return (m[3].length === 2 ? "20" + m[3] : m[3]) + "-" +
        m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0");
      const iso = String(t || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
      return iso ? iso[1] + "-" + iso[2] + "-" + iso[3] : String(t || "").trim();
    };
    const parecidas = [];
    linhas.forEach(function (l, i) {
      if (i < opts.inicio || !linhaInativa(l)) return;
      const desc = guia === "CARTÃO" ? l[1] : l[2];
      const valor = guia === "CONTAS A PAGAR" ? valorPlanilha(l[3]) : valorPlanilha(l[5]);
      const bancoLinha = guia === "CARTÃO" ? "" : (normalizarBanco(l[1]) || celulaTexto(l[1]));
      if (normDesc(desc) === normDesc(item.descricao) &&
          centavos(Math.abs(valor)) === centavos(Math.abs(item.valor)) &&
          (!item.banco || !bancoLinha || bancoLinha === item.banco)) parecidas.push(i);
    });
    const exatas = parecidas.filter(function (i) {
      return normData(linhas[i][0]) === normData(item.dataOriginal) &&
        celulaTexto(linhas[i][4]) === celulaTexto(item.situacao);
    });
    candidatas = exatas.length ? exatas : parecidas;
  }
  if (!candidatas.length) {
    // Nenhuma linha antiga parecida na planilha: já saiu (outro aparelho
    // ou retry) e está resolvido. Nunca devolver "false" silencioso: a
    // fila tratava como sucesso, a linha continuava na tela e cada
    // toque baixava backup de novo sem apagar (Júlio, 30/12/2026 21:29).
    return true;
  }
  if (candidatas.length > 1) {
    throw conflito("há " + candidatas.length + " linhas antigas iguais a “" +
      item.descricao + "”; não removi nenhuma.", {
      planilha: candidatas.length + " linhas antigas iguais",
      tentativa: tentativaDoItem(item)
    });
  }
  const indice = candidatas[0];
  let reivindicada = null;
  if (!item.forcar) {
    reivindicada = await reivindicarLinha(guia, indice, cartao, linhas[indice], item, opts);
    await conferirColadoAntesFinal(guia, indice, cartao, reivindicada, item, opts);
  }
  const esperada = reivindicada ? reivindicada.comMarcador
    : linhaNormalizada(linhas[indice], opts.nColunas);
  await apagarLinhaFisica(guia, esperada, item, opts);
  return true;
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
function textoDoDoc(doc) {
  let texto = "";
  ((doc && doc.body && doc.body.content) || []).forEach(function (bloco) {
    ((bloco.paragraph && bloco.paragraph.elements) || []).forEach(function (el) {
      if (el.textRun && el.textRun.content) texto += el.textRun.content;
    });
  });
  return texto;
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
    const restantes = estado.fila.slice();
    for (const item of estado.fila.slice()) {
      // Conflito esperando a decisão do Júlio: preserva e não tenta sozinho.
      if (item.conflito && !item.forcar) continue;
      try {
        if (item.tipo === "dose") {
          // Dose é única por dia+remédio+hora: se já está lá (outro
          // aparelho ou nova tentativa), não duplica.
          const nomeComDose = (item.medicacao || "Carbamazepina") +
            (item.dose ? " — dose: " + item.dose : "");
          const doseValores = [dataBR(item.data), nomeComDose,
            item.horarioPrevisto, item.horarioRegistrado, "Tomado", "Registrado no app offline"];
          const rDoses = await lerPlanilha(FONTES.diario, "Registro de Medicação!B:G");
          const doseJa = (rDoses.values || []).some(function (l) {
            return celulaTexto((l || [])[0]) === doseValores[0] &&
              celulaTexto((l || [])[1]).toLowerCase() === doseValores[1].toLowerCase() &&
              celulaTexto((l || [])[2]) === celulaTexto(doseValores[2]);
          });
          if (!doseJa) await acrescentarLinha(FONTES.diario, "Registro de Medicação!B:G", doseValores);
        } else if (item.tipo === "registro-escrito") {
          /* v.128: resumo do ciclo na aba Registro Escrito (B=Data,
             C=Registro). Anti-duplicação: se já há resumo daquele
             dia, não grava outro. O texto final junta o que o
             aparelho conhecia com o que a planilha já tem do dia
             (ex.: dose registrada pelo chat), sem inventar nada. */
          const dataResumo = dataBR(item.data);
          const rEscrito = await lerPlanilha(FONTES.diario, "Registro Escrito!B:C");
          const jaTemResumo = (rEscrito.values || []).some(function (l) {
            return celulaTexto((l || [])[0]) === dataResumo &&
              celulaTexto((l || [])[1]) !== "";
          });
          if (!jaTemResumo) {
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
            } catch (e) { /* sem a leitura, vale o que o aparelho conhecia */ }
            const textoResumo = gerarTextoRegistroEscrito(doses) || item.texto || "";
            if (textoResumo) {
              await acrescentarLinha(FONTES.diario, "Registro Escrito!B:C",
                [dataResumo, textoResumo]);
            }
          }
        } else if (item.tipo === "sintoma") {
          /* v.128: novo layout do Diário — B=Data, C=Hora, D=Sintoma,
             E=Observações (Intensidade e Duração removidas). */
          const sintomaValores = [dataBR(item.data), item.hora, item.texto, "Registrado no app offline"];
          await acrescentarSemDuplicar(item, FONTES.diario, "Diário de Sintomas!B:E",
            sintomaValores, "Diário de Sintomas!B:E",
            function (l) { return celulasIguais(l, sintomaValores, 0); });
        } else if (item.tipo === "financa" || item.tipo === "transferencia") {
          await enviarLancamentoFinanceiro(item);
        } else if (item.tipo === "nota") {
          await enviarNota(item);
        } else if (item.tipo === "apagar-nota") {
          await apagarNota(item);
        } else if (item.tipo === "solicitacao") {
          const solValores = [item.protocolo, dataBR(item.data), item.quem, item.tipoSol, "", item.resumo, "Não", ""];
          await acrescentarSemDuplicar(item, FONTES.solicitacoes, "Solicitações!B:I",
            solValores, "Solicitações!B:I",
            function (l) { return celulasIguais(l, solValores, 0); });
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
          // Sem valor anterior conhecido (item antigo da fila), nao da para
          // saber se a planilha mudou depois do lancamento: preserva e
          // pergunta, em vez de sobrescrever confiando na leitura fresca.
          if (!item.forcar && (item.valorAnterior === undefined || item.valorAnterior === null)) {
            const atualLimite = await lerPlanilha(FONTES.financas, "CARTÃO!B4");
            const deLimite = celulaTexto(((atualLimite.values || [])[0] || [])[0]);
            if (centavos(valorPlanilha(deLimite)) !== centavos(item.valor)) {
              throw conflito("o limite do cartão pode ter mudado na planilha depois deste lançamento.", {
                planilha: "limite " + deLimite, tentativa: "limite " + reais(item.valor || 0)
              });
            }
          } else {
            let deLimite = item.valorAnterior === undefined || item.valorAnterior === null
              ? null : String(item.valorAnterior).replace(".", ",");
            if (deLimite === null) {
              const atualF = await lerPlanilha(FONTES.financas, "CARTÃO!B4");
              deLimite = celulaTexto(((atualF.values || [])[0] || [])[0]);
            }
            const trocouLimite = await trocarCelulaSe("CARTÃO", 3, 1, deLimite,
              String(item.valor).replace(".", ","));
            if (!trocouLimite) {
              const atualLimite = await lerPlanilha(FONTES.financas, "CARTÃO!B4");
              const agoraLimite = celulaTexto(((atualLimite.values || [])[0] || [])[0]);
              if (centavos(valorPlanilha(agoraLimite)) !== centavos(item.valor)) {
                throw conflito("o limite do cartão mudou na planilha depois deste lançamento.", {
                  planilha: "limite " + agoraLimite, tentativa: "limite " + reais(item.valor || 0)
                });
              }
            }
          }
        } else if (item.tipo === "alerta-config") {
          // So grava por cima do valor que o app conhecia ao lancar. Se a
          // planilha mudou depois (edicao manual ou outro aparelho), vira
          // conflito preservado para a decisao do Julio — nunca sobrescreve
          // confiando apenas na leitura fresca nem no relogio do aparelho.
          const atualAlerta = await lerPlanilha(FONTES.financas, "RESUMO!H13:H14");
          const dePct = celulaTexto(((atualAlerta.values || [])[0] || [])[0]);
          const deSaldo = celulaTexto(((atualAlerta.values || [])[1] || [])[0]);
          const jaIgual = centavos(valorPlanilha(dePct)) === centavos(item.creditoPct) &&
            centavos(valorPlanilha(deSaldo)) === centavos(item.saldoBaixo);
          if (!jaIgual) {
            const conhecido = item.forcar || (item.pctAnterior !== undefined && item.saldoAnterior !== undefined &&
              centavos(valorPlanilha(dePct)) === centavos(item.pctAnterior) &&
              centavos(valorPlanilha(deSaldo)) === centavos(item.saldoAnterior));
            if (!conhecido) throw conflito("os alertas mudaram na planilha depois deste lançamento.", {
              planilha: "alerta cartão " + dePct + " · saldo mínimo " + deSaldo,
              tentativa: "alerta cartão " + item.creditoPct + " · saldo mínimo " + reais(item.saldoBaixo || 0)
            });
            const trocouPct = await trocarCelulaSe("RESUMO", 12, 7, dePct,
              String(item.creditoPct).replace(".", ","));
            const trocouSaldo = trocouPct && await trocarCelulaSe("RESUMO", 13, 7, deSaldo,
              String(item.saldoBaixo).replace(".", ","));
            if (!trocouPct || !trocouSaldo) {
              const relido = await lerPlanilha(FONTES.financas, "RESUMO!H13:H14");
              const rPct = celulaTexto(((relido.values || [])[0] || [])[0]);
              const rSaldo = celulaTexto(((relido.values || [])[1] || [])[0]);
              if (!(centavos(valorPlanilha(rPct)) === centavos(item.creditoPct) &&
                    centavos(valorPlanilha(rSaldo)) === centavos(item.saldoBaixo))) {
                throw conflito("os alertas mudaram na planilha no instante da gravação.", {
                  planilha: "alerta cartão " + rPct + " · saldo mínimo " + rSaldo,
                  tentativa: "alerta cartão " + item.creditoPct + " · saldo mínimo " + reais(item.saldoBaixo || 0)
                });
              }
            }
          }
        } else if (item.tipo === "limite-cheque" || item.tipo === "parcelamento-novo") {
          // Sem equivalente na planilha nova: fica na fila, com aviso, sem apagar.
          throw new Error("Item antigo (" + item.tipo + ") não existe na planilha nova; ficou guardado na fila.");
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
        } else if (item.tipo === "cartao") {
          await enviarLancamentoFinanceiro(item);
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
        delete item.conflito; delete item.forcar; delete item.ultimoErro;
        const indice = restantes.findIndex(function (x) { return x.id === item.id; });
        if (indice >= 0) restantes.splice(indice, 1);
        _incorporarPendentes(restantes, item.id);
        estado.fila = restantes.slice();
        salvar(); _incorporarPendentes(restantes, item.id); desenharFila();
      } catch (e) {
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
      const fim = new Date(inicio.getTime() + 31 * 24 * 60 * 60 * 1000);
      const url = "https://www.googleapis.com/calendar/v3/calendars/primary/events" +
        "?timeMin=" + encodeURIComponent(inicio.toISOString()) +
        "&timeMax=" + encodeURIComponent(fim.toISOString()) +
        "&singleEvents=true&orderBy=startTime";
      const r = await chamarGoogle(url);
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
            : "dia todo"
        };
      });
      const locais = estado.compromissos.filter(c => !c.googleId);
      estado.compromissos = vindos.concat(locais);
    } catch (e) { falhas.push(e.message); } })()
,
    // Hoje e Prazos: tarefas com data e subtarefas da lista "Minhas tarefas"
    (async function () { try {
      const listaId = await pegarListaTarefas();
      const r = await chamarGoogle("https://tasks.googleapis.com/tasks/v1/lists/" + listaId + "/tasks?showCompleted=true&maxResults=100");
      const itens = r.items || [];
      if (itens.length) {
        const maes = itens.filter(t => !t.parent);
        const vindas = maes.map(function (t) {
          const anterior = estado.tarefas.find(x => x.googleId === t.id);
          return {
            id: anterior ? anterior.id : novoId(), googleId: t.id, texto: t.title,
            feita: t.status === "completed",
            data: t.due ? t.due.slice(0, 10) : hojeISO(),
            subtarefas: itens.filter(x => x.parent === t.id).map(function (x) {
              const subAnterior = anterior && (anterior.subtarefas || []).find(y => y.googleId === x.id);
              return { id: subAnterior ? subAnterior.id : novoId(), googleId: x.id,
                       texto: x.title, feita: x.status === "completed" };
            })
          };
        });
        // tarefas locais ainda sem googleId (offline, na fila) não somem
        const locais = estado.tarefas.filter(t => !t.googleId && !t.exemplo);
        estado.tarefas = vindas.concat(locais);
      }
    } catch (e) { falhas.push(e.message); } })()
,
    // Finanças (planilha nova): RESUMO, EXTRATO, CARTÃO e CONTAS A PAGAR.
    (async function () { try {
      const rResumo = await lerPlanilha(FONTES.financas, "RESUMO!A:H");
      const resumo = rResumo.values || [];
      const saldos = {};
      resumo.slice(4, 8).forEach(function (l) {
        const b = normalizarBanco(l[0]);
        if (b) saldos[b] = valorPlanilha(l[4]);
      });
      BANCOS.forEach(function (b) { if (!(b in saldos)) saldos[b] = 0; });
      estado.saldosBancos = saldos;
      const pct = valorPlanilha(resumo[12] && resumo[12][7]);
      const saldoMin = valorPlanilha(resumo[13] && resumo[13][7]);
      const alertaPendente = (estado.fila || []).some(function (i) { return i.tipo === "alerta-config"; });
      if (!alertaPendente && pct > 0) {
        estado.alertasFin = { creditoPct: pct, saldoBaixo: saldoMin };
      }
      const rExtrato = await lerPlanilha(FONTES.financas, "EXTRATO!A:G");
      const porBanco = {};
      bancosConhecidos().forEach(function (b) { porBanco[b] = []; });
      (rExtrato.values || []).slice(5).forEach(function (l) {
        if (linhaInativa(l)) return;
        const banco = normalizarBanco(l[1]);
        if (!banco || !String(l[2] || "").trim()) return;
        if (!porBanco[banco]) porBanco[banco] = [];
        const saida = String(l[3] || "").trim() === "Saída";
        porBanco[banco].push({ data: l[0] || "", banco: banco, historico: l[2],
          valor: Math.abs(valorPlanilha(l[5])) * (saida ? -1 : 1),
          tipo: saida ? "saida" : "entrada", obs: l[6] || "",
          situacao: String(l[4] || "").trim() || "Realizado",
          rotulo: String(l[4] || "").trim() === "Previsto" ? "previsto" : "" });
      });
      estado.extratoCompleto = Object.keys(porBanco).reduce(function (a, b) {
        return a.concat(porBanco[b]); }, []);
      // Banco fora do RESUMO (adicionado por ele): saldo confirmado é a
      // soma dos lançamentos realizados dele no EXTRATO.
      Object.keys(porBanco).forEach(function (b) {
        if (BANCOS.indexOf(b) < 0) {
          estado.saldosBancos[b] = porBanco[b]
            .filter(function (l) { return l.situacao !== "Previsto"; })
            .reduce(function (a, l) { return a + l.valor; }, 0);
        }
      });
      Object.keys(porBanco).forEach(function (b) { porBanco[b] = porBanco[b].slice(-4).reverse(); }); // v.128: 4 por banco, mais recentes primeiro
      estado.extratoBancos = porBanco;
      const rCartao = await lerPlanilha(FONTES.financas, "CARTÃO!A:F");
      const cartao = rCartao.values || [];
      estado.cartaoNovo = {
        limiteTotal: valorPlanilha(cartao[3] && cartao[3][1]),
        divida: valorPlanilha(cartao[7] && cartao[7][1]),
        limiteDisponivel: valorPlanilha(cartao[8] && cartao[8][1]),
        fatura: valorPlanilha(cartao[10] && cartao[10][1])
      };
      estado.cartaoCompleto = cartao.slice(12)
        .filter(function (l) { return String(l[1] || "").trim() && !linhaInativa(l); })
        .map(function (l) {
          const pagamento = String(l[3] || "").trim() === "Pagamento";
          return { data: l[0] || "", historico: l[1],
            valor: Math.abs(valorPlanilha(l[5])) * (pagamento ? -1 : 1),
            tipo: pagamento ? "entrada" : "saida", obs: l[2] || "",
            rotulo: pagamento ? "pagamento" : "compra" };
        });
      /* v.129: exibição do cartão em 4 mais recentes, igual aos
         bancos. cartaoCompleto continua com TODOS os movimentos,
         para a conferência de possível duplicação. */
      estado.ultimosCartao = estado.cartaoCompleto.slice(-4).reverse();
      let rContas = { values: [] };
      try { rContas = await lerPlanilha(FONTES.financas, "CONTAS A PAGAR!A:F"); } catch (e) { /* aba migrada/excluída */ }
      // Linhas antigas marcadas Excluído/Substituído: mostradas para o
      // Júlio decidir; nunca removidas sem backup + confirmação dele.
      estado.linhasHistoricasFinancas = []
        .concat((rExtrato.values || []).slice(5).filter(function (l) { return linhaInativa(l) && String(l[2] || "").trim(); })
          .map(function (l) { return { guia: "EXTRATO", data: l[0] || "", banco: normalizarBanco(l[1]) || l[1] || "",
            descricao: l[2], valor: Math.abs(valorPlanilha(l[5])), situacao: String(l[4] || "").trim(), obs: l[6] || "" }; }))
        .concat(cartao.slice(12).filter(function (l) { return linhaInativa(l) && String(l[1] || "").trim(); })
          .map(function (l) { return { guia: "CARTÃO", data: l[0] || "", banco: "",
            descricao: l[1], valor: Math.abs(valorPlanilha(l[5])), situacao: String(l[4] || "").trim(), obs: l[2] || "" }; }))
        .concat((rContas.values || []).slice(5).filter(function (l) { return linhaInativa(l) && String(l[2] || "").trim(); })
          .map(function (l) { return { guia: "CONTAS A PAGAR", data: l[0] || "", banco: normalizarBanco(l[1]) || l[1] || "",
            descricao: l[2], valor: Math.abs(valorPlanilha(l[3])), situacao: String(l[4] || "").trim(), obs: l[5] || "" }; }));
      estado.contasPagar = estado.extratoCompleto
        .filter(function (l) { return l.situacao === "Previsto" && l.valor < 0; })
        .map(function (l) { return { vencimento: l.data, banco: l.banco, descricao: l.historico,
          valor: Math.abs(l.valor), obs: l.obs, status: "Pendente" }; });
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
      const hojeBR = dataBR(hojeISO());
      const hoje = hojeISO();
      if (!estado.doses[hoje]) estado.doses[hoje] = {};
      (r.values || []).forEach(function (linha) {
        if ((linha[1] || "").trim() !== hojeBR) return;
        const nome = (linha[2] || "").trim().toLowerCase();
        const previsto = (linha[3] || "").trim();
        const registrado = (linha[4] || "").trim();
        if (!nome || !previsto || !registrado) return;
        const med = estado.medicacoes.find(function (m) {
          const n = m.nome.toLowerCase();
          return nome === n || nome.indexOf(n + " — dose:") === 0;
        });
        const chave = (med ? med.id : nome) + "|" + previsto;
        if (!estado.doses[hoje][chave]) estado.doses[hoje][chave] = registrado;
      });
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
        const completo = obs && obs !== "Registrado no app offline"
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
    // Minhas solicitações: guia Solicitações da planilha MINHAS SOLICITAÇÕES
    (async function () { try {
      const r = await lerPlanilha(FONTES.solicitacoes, "Solicitações!B:I");
      estado.solicitacoesPlanilha = (r.values || []).slice(4)
        .filter(function (linha) { return linha.some(function (c) { return String(c || "").trim(); }); })
        .map(function (linha) {
          return { protocolo: linha[0] || "", data: linha[1] || "", quem: linha[2] || "",
            tipo: linha[3] || "", resposta: linha[4] || "", resumo: linha[5] || "",
            respondida: linha[6] || "", dataResposta: linha[7] || "" };
        });
    } catch (e) { falhas.push(e.message); } })()
,
    ]) { await passo; }
    estado.ultimaSync = new Date().toISOString();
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
  navigator.serviceWorker.addEventListener("controllerchange", function () {
    avisoDiscreto("Nova versão pronta — ela entra quando você fechar e abrir o app. Nada foi interrompido.");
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
window.addEventListener("online", sincronizarSePuder);
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState === "visible" && (!estado.ultimaSync || Date.now() - new Date(estado.ultimaSync).getTime() > 60000)) sincronizarSePuder();
});
setInterval(sincronizarSePuder, 60 * 1000);
setTimeout(sincronizarSePuder, 1500);

/* ---------- desenho geral ---------- */
function desenharSolicitacoes() {
  const caixa = document.getElementById("tabela-solicitacoes");
  if (!caixa || !estado.solicitacoesPlanilha) return;
  caixa.innerHTML = "";
  if (estado.solicitacoesPlanilha.length === 0) {
    caixa.innerHTML = '<p class="ajuda">Nenhuma solicitação na planilha ainda.</p>';
    return;
  }
  estado.solicitacoesPlanilha.forEach(function (sol) {
    const cartao = document.createElement("div");
    cartao.className = "solicitacao";
    const cabeca = document.createElement("div");
    cabeca.className = "sol-cabeca";
    const data = document.createElement("span");
    data.className = "sol-data";
    data.textContent = sol.data + (sol.tipo ? " · " + sol.tipo : "");
    const status = document.createElement("span");
    const respondida = String(sol.respondida || "").toLowerCase().startsWith("s");
    status.className = "sol-status" + (respondida ? " respondida" : "");
    status.textContent = respondida ? "Respondida" : "Aguardando resposta";
    cabeca.append(data, status);
    cartao.appendChild(cabeca);
    function linha(rotulo, valor) {
      if (!valor) return;
      const p = document.createElement("p");
      const b = document.createElement("span");
      b.className = "sol-rotulo"; b.textContent = rotulo + ": ";
      p.append(b, document.createTextNode(valor));
      cartao.appendChild(p);
    }
    linha("Quem atendeu", sol.quem);
    linha("Protocolo", sol.protocolo);
    linha("Resumo", sol.resumo);
    linha("Resposta", sol.resposta);
    linha("Data da resposta", sol.dataResposta);
    caixa.appendChild(cartao);
  });
}
(document.getElementById("form-solicitacao") || document.createElement("form")).addEventListener("submit", function (ev) {
  ev.preventDefault();
  const resumo = document.getElementById("sol-resumo").value.trim();
  const protocolo = document.getElementById("sol-protocolo").value.trim();
  const quem = document.getElementById("sol-quem").value.trim();
  const tipoSol = document.getElementById("sol-tipo").value;
  guardarComFeedback(botaoDoFormulario(ev), {
    sucesso: "✓ Solicitação salva neste aparelho. ⏳ Ainda não sincronizada com a planilha MINHAS SOLICITAÇÕES — vai na próxima sincronização.",
    executar: function () {
      if (!resumo) { alert("Escreva o resumo da solicitação."); return false; }
      enfileirar({ tipo: "solicitacao", data: hojeISO(),
        protocolo: protocolo, quem: quem, tipoSol: tipoSol, resumo: resumo });
      desenharFila();
    },
    limpar: function () {
      document.getElementById("sol-protocolo").value = "";
      document.getElementById("sol-quem").value = "";
      document.getElementById("sol-resumo").value = "";
    } });
});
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
  const ul = document.getElementById("resumo-geral");
  if (!ul) return;
  const hoje = hojeISO();
  const deHoje = (estado.tarefas || []).filter(t => !t.feita && t.data === hoje && !t.exemplo);
  const atrasadas = (estado.tarefas || []).filter(t => !t.feita && t.data && t.data < hoje && !t.exemplo);
  const eventosHoje = (estado.compromissos || []).filter(c => c.data === hoje)
    .sort((x, y) => String(x.hora).localeCompare(String(y.hora)));
  const proxPost = (estado.postagens || []).find(p => String(p.status).indexOf("POSTADO") !== 0);
  const ultimaLeitura = (estado.ondeParei || []).slice(-1)[0];
  ul.innerHTML = "";
  function tituloResumo(texto) {
    const li = document.createElement("li");
    li.className = "resumo-titulo";
    li.textContent = texto;
    ul.appendChild(li);
  }
  function linhaTarefaResumo(t, atrasada) {
    const li = document.createElement("li");
    li.className = "resumo-item";
    const check = document.createElement("input");
    check.type = "checkbox"; check.checked = false;
    check.setAttribute("aria-label", "Marcar como feita: " + t.texto);
    check.addEventListener("change", function () {
      guardarComFeedback(check, { executar: function () {
        const anterior = !!t.feita;
        t.feita = true; desenharTudo();
        enfileirar({ tipo: "tarefa-feita", tarefaId: t.id, texto: t.texto, feita: true,
          anterior: anterior, googleId: t.googleId || null });
      } });
    });
    const span = document.createElement("span");
    span.className = "texto" + (atrasada ? " vencida" : "");
    span.textContent = dataBR(t.data) + " — " + t.texto + (atrasada ? " (atrasada)" : "");
    li.append(check, span, botaoAdiarTarefa(t));
    ul.appendChild(li);
  }
  tituloResumo("Tarefas de hoje: " + deHoje.length + (atrasadas.length ? " · atrasadas: " + atrasadas.length : ""));
  atrasadas.forEach(function (t) { linhaTarefaResumo(t, true); });
  deHoje.forEach(function (t) { linhaTarefaResumo(t, false); });
  if (!deHoje.length && !atrasadas.length) {
    const li = document.createElement("li");
    li.className = "vazio"; li.textContent = "Nenhuma tarefa para hoje.";
    ul.appendChild(li);
  }
  tituloResumo("Eventos de hoje: " + eventosHoje.length);
  eventosHoje.forEach(function (c) {
    const li = document.createElement("li");
    li.className = "resumo-item";
    const span = document.createElement("span");
    span.className = "texto";
    span.textContent = dataBR(c.data) + " · " + c.hora + " — " + c.texto;
    li.append(span, botaoAdiarCompromisso(c));
    ul.appendChild(li);
  });
  if (!eventosHoje.length) {
    const li = document.createElement("li");
    li.className = "vazio"; li.textContent = "Nenhum evento com hora hoje.";
    ul.appendChild(li);
  }
  const linhas = [
    proxPost ? "Próxima postagem: " + (proxPost.dataTexto||"sem data") + (proxPost.hora?" às "+proxPost.hora:"") + " — " + proxPost.titulo : "Nenhuma postagem programada",
    ultimaLeitura ? "Onde parei: " + ultimaLeitura.data + " — " + (ultimaLeitura.referencia || ultimaLeitura.historico) : "Onde parei: sincronize para ver",
    estado.ultimaSync ? "Última sincronização: " + new Date(estado.ultimaSync).toLocaleString("pt-BR") : "Ainda não sincronizou neste aparelho"
  ];
  linhas.forEach(function (t) { const li=document.createElement("li"); li.textContent=t; ul.appendChild(li); });
}

/* ---------- Planilhas dentro do app (v.116, somente leitura) ----------
   Mostra, no celular, as planilhas e abas a partir do que a sincronização
   JÁ traz para o aparelho (estado). Não busca nada novo e não escreve
   nada: é só leitura organizada, com somas do que está na tela. Aba que a
   sincronização não traz aparece marcada como tal, sem inventar dado. */
function montarPlanilhasHtml(e) {
  e = e || {};
  const esc = escHtml;
  /* v.123: cada linha vira um cartão com cada informação identificada
     pelo nome da coluna — descrição, data, banco e valor completos,
     sem corte e sem arrastar para os lados, em qualquer largura. */
  const cartaoLinha = function (cabecalhos, linha, total) {
    const campos = linha.map(function (c, i) {
      const rotulo = cabecalhos[i] || "";
      const valor = String(c == null ? "" : c);
      if (!valor && !rotulo) return "";
      return '<div class="campo-cartao"><span class="campo-rotulo">' +
        esc(rotulo || "Valor") + '</span><span class="campo-valor">' +
        (total ? "<strong>" + esc(valor) + "</strong>" : esc(valor)) +
        "</span></div>";
    }).join("");
    return '<div class="linha-cartao' + (total ? " linha-total" : "") + '">' + campos + "</div>";
  };
  const tabela = function (cabecalhos, linhas, rodape) {
    if (!linhas.length) return '<p class="ajuda">Nada aqui ainda. Sincronize para trazer.</p>';
    return '<div class="linhas-cartoes">' +
      linhas.map(function (l) { return cartaoLinha(cabecalhos, l, false); }).join("") +
      (rodape ? cartaoLinha(cabecalhos, rodape, true) : "") + "</div>";
  };
  const aba = function (nome, conteudo) {
    return '<div class="aba-planilha"><h4>' + esc(nome) + "</h4>" + conteudo + "</div>";
  };
  const planilha = function (nome, abas, aberta) {
    return '<details class="planilha-cartao"' + (aberta ? " open" : "") +
      '><summary>📊 ' + esc(nome) + "</summary>" + abas.join("") + "</details>";
  };
  const soma = function (lista, f) {
    return (lista || []).reduce(function (a, x) { return a + (f ? f(x) : x); }, 0);
  };

  // Finanças por banco e cartão — nova
  const saldos = e.saldosBancos || {};
  const totalBancos = soma(BANCOS, function (b) { return saldos[b] || 0; });
  const extratoLinhas = [];
  let entradasTela = 0, saidasTela = 0;
  BANCOS.forEach(function (b) {
    ((e.extratoBancos || {})[b] || []).forEach(function (l) {
      extratoLinhas.push([l.data || "", b, l.historico || "",
        l.valor >= 0 ? "Entrada" : "Saída", reais(Math.abs(l.valor || 0))]);
      if (l.valor >= 0) entradasTela += l.valor; else saidasTela += Math.abs(l.valor);
    });
  });
  const cartao = e.cartaoNovo || {};
  /* v.129: aba Planilhas também mostra só os 4 mais recentes do
     cartão (mesmo se a lista guardada ainda tiver 10). */
  const ultimosCartaoTela = (e.ultimosCartao || []).slice(0, 4);
  const contas = e.contasPagar || [];
  const pendentes = contas.filter(function (c) {
    return String(c.status || "Pendente").trim() === "Pendente";
  });
  const financas = planilha("Finanças por banco e cartão — nova", [
    aba("RESUMO", tabela(["Banco", "Saldo confirmado"],
      BANCOS.map(function (b) { return [b, reais(saldos[b] || 0)]; }),
      ["Total nos bancos", reais(totalBancos)])),
    aba("EXTRATO (4 mais recentes de cada banco)", tabela(
      ["Data", "Banco", "Descrição", "Tipo", "Valor"], extratoLinhas,
      ["Soma do que está aqui", "", "", "Entradas " + reais(entradasTela),
       "Saídas " + reais(saidasTela)])),
    aba("CARTÃO (4 mais recentes)", tabela(["", "Valor"], [
      ["Limite total", reais(cartao.limiteTotal || 0)],
      ["Limite disponível", reais(cartao.limiteDisponivel || 0)],
      ["Dívida total", reais(cartao.divida || 0)],
      ["Fatura aberta", reais(cartao.fatura || 0)]
    ]) + tabela(["Data", "Descrição", "Tipo", "Valor"],
      ultimosCartaoTela.map(function (l) {
        return [l.data || "", l.historico || "", l.rotulo || "", reais(Math.abs(l.valor || 0))];
      }),
      ["Soma do que está aqui", "", "", reais(soma(ultimosCartaoTela,
        function (l) { return Math.abs(l.valor || 0); }))])),
    aba("CONTAS A PAGAR", tabela(["Vencimento", "Banco", "Descrição", "Valor", "Status"],
      contas.map(function (c) {
        return [c.vencimento || "", c.banco || "", c.descricao || "",
          reais(Math.abs(c.valor || 0)), c.status || "Pendente"];
      }),
      ["Total pendente", "", "", reais(soma(pendentes,
        function (c) { return Math.abs(c.valor || 0); })), pendentes.length + " conta(s)"])),
    aba("PLANEJAMENTO MENSAL",
      '<p class="ajuda">Esta aba não vem na sincronização do app; veja na planilha.</p>')
  ], true);

  // POSTAGENS
  const postagens = e.postagens || [];
  const porStatus = {};
  postagens.forEach(function (p) {
    const st = String(p.status || "(sem status)").trim().toUpperCase();
    porStatus[st] = (porStatus[st] || 0) + 1;
  });
  /* v.128: EM CONSTRUÇÃO e EM PLANEJAMENTO no topo, com todas as
     informações de cada tema (disciplina, data, status da planilha e
     hora) — nenhum tema fica fora de alguma seção. */
  const linhaPost = function (p) {
    return [p.disciplina || "", p.titulo || "", p.dataTexto || "",
      p.status || "", p.hora || ""];
  };
  const emConstrucao = postagens.filter(function (p) {
    return String(p.status || "").toUpperCase().indexOf("CONSTRU") === 0;
  });
  const postadosPlan = postagens.filter(function (p) {
    return String(p.status || "").toUpperCase().indexOf("POSTADO") === 0;
  });
  const emPlanejamento = postagens.filter(function (p) {
    return emConstrucao.indexOf(p) < 0 && postadosPlan.indexOf(p) < 0;
  });
  const cabPost = ["Disciplina", "Tema", "Data", "Status", "Hora"];
  const post = planilha("POSTAGENS", [
    aba("EM CONSTRUÇÃO", tabela(cabPost, emConstrucao.map(linhaPost),
      ["Total em construção", emConstrucao.length + " tema(s)", "", "", ""])),
    aba("EM PLANEJAMENTO", tabela(cabPost, emPlanejamento.map(linhaPost),
      ["Total em planejamento", emPlanejamento.length + " tema(s)",
       Object.keys(porStatus).map(function (st) {
         return st + ": " + porStatus[st]; }).join(" · "), "", ""])),
    aba("POSTADOS", tabela(cabPost, postadosPlan.map(linhaPost),
      ["Total postados", postadosPlan.length + " tema(s)", "", "", ""])),
    aba("CAIXA ENTRADA", tabela(["Tema"],
      (e.caixaEntrada || []).map(function (t) { return [t]; }),
      ["Total", (e.caixaEntrada || []).length + " ideia(s)"]))
  ]);

  // Diário de sintomas (doses de hoje já trazidas)
  const hoje = hojeISO();
  const dosesHoje = (e.doses || {})[hoje] || {};
  const diario = planilha("Diário de sintomas", [
    aba("Diário de Sintomas (recentes)", tabela(["Data", "Hora", "Sintoma / observação"],
      (e.sintomas || []).slice(-10).reverse().map(function (s) {
        return [dataBR(s.data), s.hora || "", s.texto || ""];
      }),
      ["Total neste aparelho", (e.sintomas || []).length + " anotação(ões)", ""])),
    aba("Registro de Medicação (hoje)", tabela(["Remédio", "Hora programada", "Hora tomada"],
      Object.keys(dosesHoje).sort().map(function (chave) {
        const partes = chave.split("|");
        const med = (e.medicacoes || []).find(function (m) { return m.id === partes[0]; });
        return [med ? med.nome : partes[0], partes[1] || "", dosesHoje[chave]];
      }),
      ["Total hoje", Object.keys(dosesHoje).length + " dose(s) registrada(s)", ""]))
  ]);

  // ONDE PAREI
  const onde = planilha("ONDE PAREI", [
    aba("ONDE PAREI", tabela(["Data", "Leitura", "Referência", "Minutos"],
      (e.ondeParei || []).slice().reverse().map(function (r) {
        return [r.data || "", r.historico || "", r.referencia || "", r.minutos || ""];
      }),
      ["Total", (e.ondeParei || []).length + " registro(s)", "",
       soma(e.ondeParei, function (r) { return Number(r.minutos) || 0; }) + " min"]))
  ]);

  // MINHAS SOLICITAÇÕES
  const sols = e.solicitacoesPlanilha || [];
  const respondidas = sols.filter(function (x) {
    return String(x.respondida || "").toLowerCase().startsWith("s");
  }).length;
  const solicitacoes = planilha("MINHAS SOLICITAÇÕES", [
    aba("Solicitações", tabela(["Protocolo", "Data", "Quem", "Resumo", "Respondida"],
      sols.map(function (x) {
        return [x.protocolo || "", x.data || "", x.quem || "", x.resumo || "",
          x.respondida || ""];
      }),
      ["Total", sols.length + " solicitação(ões)", respondidas + " respondida(s)", "", ""]))
  ]);

  const cabeca = '<p class="ajuda">Somente leitura: o que a sincronização já trouxe ' +
    'para este aparelho. Nada aqui altera as planilhas.' +
    (e.ultimaSync
      ? " Última sincronização: " + new Date(e.ultimaSync).toLocaleString("pt-BR",
          { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + "."
      : " Ainda não sincronizou neste aparelho — sincronize para trazer os dados.") +
    ((e.fila || []).length
      ? " Há " + e.fila.length + " item(ns) esperando envio, ainda não confirmados nas planilhas."
      : "") + "</p>";
  return cabeca + financas + post + diario + onde + solicitacoes;
}
function desenharPlanilhas() {
  const caixa = document.getElementById("planilhas-conteudo");
  if (!caixa) return;
  caixa.innerHTML = montarPlanilhasHtml(estado);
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
  [desenharResumo,desenharCabecalho,desenharCompromissos,desenharTarefas,desenharPrazos,
   desenharTrilha,desenharPostagens,desenharDiario,desenharFinancas,desenharNotas,
   desenharSolicitacoes,desenharOrcamentos,desenharOndeParei,desenharPedagogico,desenharPlanilhas,desenharFila]
   .forEach(function(f){ try { f(); } catch(e) {} });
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
        if (abertosAntes[i + ":" + (sum ? sum.textContent : "")]) det.open = true;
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
document.getElementById("nova-tarefa-data").value = hojeISO();
document.getElementById("compromisso-data").value = hojeISO();
desenharTudo();

/* ---------- funcionar offline (service worker) ---------- */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("sw.js").then(function (reg) {
      if (!reg || !reg.addEventListener) return;
      reg.addEventListener("updatefound", function () {
        const novo = reg.installing;
        if (!novo || !novo.addEventListener) return;
        novo.addEventListener("statechange", function () {
          if (novo.state === "installed" && navigator.serviceWorker.controller) {
            avisoDiscreto("Nova versão pronta — ela entra quando você fechar e abrir o app. Nada foi interrompido.");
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



document.addEventListener("change", function(ev){ if (ev.target && (ev.target.id==="plan-mes" || ev.target.id==="plan-fatura-modo")) desenharPlanejamento(); });
