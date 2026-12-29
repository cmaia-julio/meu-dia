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
  financas: "1gCdIhX-wsStaPgdjtaxE-BAq9f0JRR9sxAuPm4UdYik",    // Finanças — mês a mês (28/12/2026)
  solicitacoes: "1uyRsGDgTRzZ_eN-uL7WULjedMrd4X1MDgpcgqSEf3Js", // MINHAS SOLICITAÇÕES
  orcamentos: "1kemGYyWVUgCk2y3t7eDJ0IIhAvfua8sPvMYSikkAam0", // Orçamentos
  ondeParei: "1jYadcdS9DSjAO1R5Zddxy_h-mHss7Dr60YzEl7of-4k",  // ONDE PAREI
  pedagogico: "1cHhzS3qVKiXcPDAx-UYHOFpNLlXJgwVui_7NSYt06eA" // Pedagógico — por botão
};
const BANCOS = ["ITAÚ", "INTER", "PICPAY"]; // Jota não existe neste app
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
      { id: "carbamazepina", nome: "Carbamazepina", horarios: ["06:00", "14:00", "22:00"] }
    ],
    doses: {},             // "2026-12-28": {"carbamazepina|06:00": "06:02", ...}
    sintomas: [],
    lancamentos: [],       // {id,data,banco,historico,valor} valor + entra, - sai
    saldosPlanilha: null,  // saldos reais lidos da planilha Finanças — mês a mês na sincronização
    cartaoPlanilha: null,  // {fatura, limite} lidos da guia do mês na sincronização
    planejamentoPlanilha: null,   // {entra, sai, sobra, itens} — só leitura
    transferenciasPlanilha: null, // {bancos, itens} — só leitura
    notas: [],             // {id,data,titulo,texto,noDocs} — sincronizam para o Google Docs
    bancos: ["ITAÚ", "INTER", "PICPAY"], // bancos do app; ele inclui/exclui em Finanças
    chequePlanilha: null,  // {limite, usado, sobrou} da guia do mês
    ondeParei: [], pedagogico: null,
    fila: [],              // lançamentos esperando sincronizar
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
}
migrarEstado();
function salvar() { localStorage.setItem(CHAVE, JSON.stringify(estado)); }
function enfileirar(item) {
  // Última alteração manda: se já há um item pendente igual, ele sai e fica só o novo.
  const chave = function (i) {
    if (i.tipo === "dose") return "dose|" + i.data + "|" + i.medicacao + "|" + i.horarioPrevisto;
    if (i.tipo === "postagem-mover" || i.tipo === "postagem-status") return "postagem|" + i.titulo;
    if (i.tipo === "tema-caixa") return "caixa|" + i.tema;
    if (i.tipo === "limite-cartao" || i.tipo === "limite-cheque") return i.tipo;
    if (i.tipo === "tarefa-adiar") return "tarefa-adiar|" + i.tarefaId;
    if (i.tipo === "compromisso-adiar") return "compromisso-adiar|" + i.compromissoId;
    return null;
  };
  const minha = chave(item);
  if (minha) estado.fila = estado.fila.filter(function (i) { return chave(i) !== minha; });
  estado.fila.push(Object.assign({ id: novoId(), criadoEm: new Date().toISOString() }, item));
  salvar(); desenharFila();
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
    topo.textContent = estado.fila.length === 0
      ? "✓ Sincronização em dia — nada pendente."
      : "⚠ " + estado.fila.length + (estado.fila.length === 1 ? " item esperando" : " itens esperando") + " sincronização. Toque em ⟳ Sincronizar.";
    topo.className = "status " + (estado.fila.length === 0 ? "online" : "offline");
  }
  const el = document.getElementById("fila-status");
  el.textContent = estado.fila.length === 0
    ? "Nada esperando sincronização."
    : estado.fila.length + (estado.fila.length === 1 ? " item esperando" : " itens esperando") + " para sincronizar com o Google.";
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
    t.data = nova;
    salvar(); desenharTarefas(); desenharPrazos(); desenharCompromissos(); desenharResumo();
    enfileirar({ tipo: "tarefa-adiar", tarefaId: t.id, texto: t.texto, data: nova, googleId: t.googleId || null });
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
    c.data = nova;
    salvar(); desenharCompromissos(); desenharResumo();
    enfileirar({ tipo: "compromisso-adiar", compromissoId: c.id, texto: c.texto, data: nova, hora: c.hora, googleId: c.googleId || null });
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
document.getElementById("form-compromisso").addEventListener("submit", function (ev) {
  ev.preventDefault();
  const texto = document.getElementById("novo-compromisso").value.trim();
  const data = document.getElementById("compromisso-data").value || hojeISO();
  const hora = document.getElementById("compromisso-hora").value;
  if (!texto) return;
  if (!hora) { alert("Compromisso precisa de hora para ir ao Google Agenda. Sem hora, lance como tarefa."); return; }
  const compromisso = { id: novoId(), texto: texto, data: data, hora: hora };
  estado.compromissos.push(compromisso);
  document.getElementById("novo-compromisso").value = "";
  salvar(); desenharCompromissos();
  enfileirar({ tipo: "compromisso-novo", compromissoId: compromisso.id, texto: texto, data: data, hora: hora });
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
    t.feita = check.checked; salvar(); desenharTarefas(); desenharPrazos(); desenharResumo();
    enfileirar({ tipo: "tarefa-feita", tarefaId: t.id, texto: t.texto, feita: t.feita, googleId: t.googleId || null });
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
    estado.tarefas = estado.tarefas.filter(x => x.id !== t.id);
    salvar(); desenharTarefas(); desenharPrazos();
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
      sub.feita = c.checked; salvar(); desenharTarefas(); desenharPrazos();
      enfileirar({ tipo: "subtarefa-feita", tarefaId: t.id, subId: sub.id, texto: sub.texto, feita: sub.feita, googleId: sub.googleId || null });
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
    if (!texto) return;
    const sub = { id: novoId(), texto: texto, feita: false };
    t.subtarefas.push(sub);
    salvar(); desenharTarefas(); desenharPrazos();
    enfileirar({ tipo: "subtarefa-nova", tarefaId: t.id, subId: sub.id, texto: texto });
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
document.getElementById("form-tarefa").addEventListener("submit", function (ev) {
  ev.preventDefault();
  const campo = document.getElementById("nova-tarefa");
  const texto = campo.value.trim();
  if (!texto) return;
  const data = document.getElementById("nova-tarefa-data").value || hojeISO();
  const tarefa = { id: novoId(), texto: texto, feita: false, data: data, subtarefas: [] };
  estado.tarefas.push(tarefa);
  campo.value = ""; salvar(); desenharTarefas(); desenharPrazos();
  enfileirar({ tipo: "tarefa-nova", tarefaId: tarefa.id, texto: texto, data: data });
});

/* ---------- Trilha ---------- */
function desenharTrilha() {
  const dia = new Date().getDay();
  document.getElementById("materia-hoje").textContent = MATERIAS[dia];
  document.getElementById("horario-estudo").textContent =
    dia === 0 ? "Hoje é domingo: descanso, sem estudo programado."
              : "Estudo das 15h às 16h30, leitura lenta, síntese com as suas palavras.";
  const indicacao = document.getElementById("indicacao-hoje");
  if (indicacao) {
    indicacao.innerHTML = "";
    (INDICACOES[dia] || []).forEach(function (item) {
      const li = document.createElement("li");
      li.textContent = item;
      indicacao.appendChild(li);
    });
  }
  const ul = document.getElementById("semana-estudos");
  ul.innerHTML = "";
  [1, 2, 3, 4, 5, 6, 0].forEach(function (d) {
    const li = document.createElement("li");
    li.textContent = DIAS[d] + " — " + MATERIAS[d];
    if (d === dia) li.className = "hoje-semana";
    ul.appendChild(li);
  });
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
      estado.blocos[hoje][i] = check.checked; salvar(); desenharTrilha();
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
    estado.fila.push({ tipo: "postagem-status", titulo: p.titulo, status: sel.value,
      dataTexto: dataTexto, hora: campoHora.inp.value || "" });
    p.status = sel.value;
    if (dataTexto) p.dataTexto = dataTexto;
    if (campoHora.inp.value) p.hora = campoHora.inp.value;
    salvar(); desenharTudo();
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
    estado.fila.push({ tipo: "postagem-mover", titulo: tema,
      disciplina: campoDisc.inp.value.trim(), status: sel.value,
      dataTexto: dataTexto, hora: campoHora.inp.value || "" });
    estado.caixaEntrada = (estado.caixaEntrada || []).filter(function (t) { return t !== tema; });
    estado.postagens.push({ id: novoId(), disciplina: campoDisc.inp.value.trim(),
      titulo: tema, data: "", status: sel.value, dataTexto: dataTexto, hora: campoHora.inp.value || "" });
    salvar(); desenharTudo();
  });
  det.append(campoDisc.wrap, campoStatus, campoData.wrap, campoHora.wrap, btn);
  return det;
}

/* ---------- Postagens ---------- */
function desenharPostagens() {
  const aPostar = document.getElementById("lista-a-postar");
  const postados = document.getElementById("lista-postados");
  aPostar.innerHTML = ""; postados.innerHTML = "";
  let qtdA = 0, qtdP = 0;
  estado.postagens.forEach(function (p) {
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
    const selo = document.createElement("span");
    selo.className = "selo " + (postado ? "selo-ok" : "selo-espera");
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
    else { aPostar.appendChild(li); qtdA++; }
  });
  if (!qtdA) aPostar.innerHTML = '<li class="vazio">Nada a postar por aqui. Sincronize para trazer da planilha.</li>';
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
    nome.textContent = med.nome;
    const campo = document.createElement("input");
    campo.type = "text"; campo.value = med.horarios.join(", ");
    campo.setAttribute("aria-label", "Horários de " + med.nome);
    const mudar = document.createElement("button");
    mudar.type = "button"; mudar.textContent = "Mudar horários";
    mudar.addEventListener("click", function () {
      const novos = lerHorarios(campo.value);
      if (novos.length === 0) { alert("Escreva os horários assim: 06:00, 14:00, 22:00"); return; }
      med.horarios = novos;
      salvar(); desenharDiario();
    });
    const retirar = document.createElement("button");
    retirar.type = "button"; retirar.textContent = "Retirar";
    retirar.addEventListener("click", function () {
      if (!confirm("Retirar " + med.nome + " das medicações? O que já foi registrado continua guardado.")) return;
      estado.medicacoes = estado.medicacoes.filter(function (m) { return m.id !== med.id; });
      salvar(); desenharDiario();
    });
    linha.appendChild(nome); linha.appendChild(campo);
    linha.appendChild(mudar); linha.appendChild(retirar);
    caixa.appendChild(linha);
  });
  if (estado.medicacoes.length === 0) {
    caixa.innerHTML = '<p class="vazio">Nenhuma medicação. Acrescente abaixo.</p>';
  }
}
document.getElementById("form-medicacao").addEventListener("submit", function (ev) {
  ev.preventDefault();
  const nome = document.getElementById("nova-medicacao-nome").value.trim();
  const horarios = lerHorarios(document.getElementById("nova-medicacao-horarios").value);
  if (!nome) return;
  if (horarios.length === 0) { alert("Escreva os horários assim: 06:00, 14:00, 22:00"); return; }
  estado.medicacoes.push({ id: novoId(), nome: nome, horarios: horarios });
  document.getElementById("nova-medicacao-nome").value = "";
  document.getElementById("nova-medicacao-horarios").value = "";
  salvar(); desenharDiario();
});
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
          delete estado.doses[hoje][chave];
        } else {
          const resposta = prompt(
            "Você tomou a " + med.nome + " das " + hora.replace(":00", "h") + "?\nA que horas você tomou?",
            hora);
          if (resposta === null) return;
          const m = resposta.trim().match(/^(\d{1,2})[:h](\d{2})?$/);
          if (!m) { alert("Não entendi a hora. Escreva assim: 06:00"); return; }
          const horaRegistro = String(m[1]).padStart(2, "0") + ":" + (m[2] || "00");
          estado.doses[hoje][chave] = horaRegistro;
          enfileirar({ tipo: "dose", data: hoje, medicacao: med.nome, horarioPrevisto: hora, horarioRegistrado: horaRegistro });
        }
        salvar(); desenharDiario();
      });
      caixa.appendChild(btn);
    });
  });
  if (estado.medicacoes.length === 0) {
    caixa.innerHTML = '<p class="vazio">Nenhuma medicação cadastrada. Acrescente em “Minhas medicações”.</p>';
  }
  desenharMedicacoes();
  const ul = document.getElementById("lista-sintomas");
  ul.innerHTML = "";
  estado.sintomas.slice(-10).reverse().forEach(function (s) {
    const li = document.createElement("li");
    li.textContent = dataBR(s.data) + " " + s.hora + " — " + s.texto;
    ul.appendChild(li);
  });
  if (estado.sintomas.length === 0) {
    ul.innerHTML = '<li class="vazio">Nenhuma anotação ainda.</li>';
  }
}
document.getElementById("form-sintoma").addEventListener("submit", function (ev) {
  ev.preventDefault();
  const campo = document.getElementById("novo-sintoma");
  const texto = campo.value.trim();
  if (!texto) return;
  const agora = new Date();
  const anotacao = {
    id: novoId(), data: hojeISO(),
    hora: String(agora.getHours()).padStart(2, "0") + ":" + String(agora.getMinutes()).padStart(2, "0"),
    texto: texto
  };
  estado.sintomas.push(anotacao);
  campo.value = ""; salvar(); desenharDiario();
  enfileirar({ tipo: "sintoma", data: anotacao.data, hora: anotacao.hora, texto: texto });
});

/* ---------- Finanças ---------- */
function bancosAtuais() {
  if (!Array.isArray(estado.bancos) || estado.bancos.length === 0) {
    estado.bancos = BANCOS.slice();
  }
  return estado.bancos;
}
function nomeBanco(banco) {
  if (banco === "ITAÚ") return "Itaú";
  if (banco === "INTER") return "Inter";
  if (banco === "PICPAY") return "PicPay";
  return banco.charAt(0) + banco.slice(1).toLowerCase();
}
function saldos() {
  // Saldo real vem da planilha (lido na sincronização). Por cima dele,
  // só entram os lançamentos ainda na fila, esperando sincronizar,
  // para não contar duas vezes o que já está na planilha.
  const s = {};
  bancosAtuais().forEach(function (b) { s[b] = 0; });
  if (estado.saldosPlanilha) {
    bancosAtuais().forEach(function (b) { s[b] = estado.saldosPlanilha[b] || 0; });
    estado.fila.forEach(function (item) {
      if (item.tipo !== "financa") return;
      if (item.banco.indexOf("→") >= 0) {
        const partes = item.banco.split("→").map(function (p) { return p.trim(); });
        if (s.hasOwnProperty(partes[0])) s[partes[0]] -= Math.abs(item.valor);
        if (s.hasOwnProperty(partes[1])) s[partes[1]] += Math.abs(item.valor);
      } else if (s.hasOwnProperty(item.banco)) {
        s[item.banco] += item.valor;
      }
    });
  } else {
    estado.lancamentos.forEach(function (l) { if (s.hasOwnProperty(l.banco)) s[l.banco] += l.valor; });
  }
  return s;
}
function valorPlanilha(texto) {
  if (typeof texto === "number") return texto;
  if (!texto) return 0;
  const limpo = String(texto).replace(/[R$\s.]/g, "").replace(",", ".");
  const v = parseFloat(limpo);
  return isNaN(v) ? 0 : v;
}
function classeBanco(banco) { return banco.replace("Ú", "U"); }
function desenharFinancas() {
  const s = saldos();
  const caixa = document.getElementById("saldos");
  caixa.innerHTML = "";
  // Resumo grande: saldo geral + fatura, pra bater o olho e entender
  let geral = 0;
  if (typeof estado.saldoContaPlanilha === "number") {
    geral = estado.saldoContaPlanilha;
    estado.fila.forEach(function (item) {
      if (item.tipo === "financa" && item.banco.indexOf("→") < 0) geral += item.valor;
    });
  } else {
    bancosAtuais().forEach(function (b) { geral += s[b] || 0; });
  }
  const resumoTopo = document.createElement("div");
  resumoTopo.className = "resumo-financas";
  let faturaTxt = "";
  if (estado.cartaoPlanilha) {
    let fatura = estado.cartaoPlanilha.fatura;
    estado.fila.forEach(function (item) { if (item.tipo === "cartao") fatura += item.valor; });
    faturaTxt = '<div class="resumo-linha"><span>Fatura do cartão</span><strong>' + reais(fatura) + '</strong></div>' +
      '<div class="resumo-linha"><span>Limite disponível</span><strong>' + reais(estado.cartaoPlanilha.limite) + '</strong></div>';
  }
  let chequeTxt = "";
  if (estado.chequePlanilha) {
    chequeTxt = '<div class="resumo-linha"><span>Cheque especial que sobrou</span><strong' +
      (estado.chequePlanilha.sobrou < 0 ? ' class="negativo"' : '') + '>' + reais(estado.chequePlanilha.sobrou) + '</strong></div>';
  }
  resumoTopo.innerHTML = '<p class="resumo-rotulo">Saldo geral</p>' +
    '<p class="resumo-valor' + (geral < 0 ? ' negativo' : '') + '">' + reais(geral) + '</p>' +
    faturaTxt + chequeTxt;
  caixa.appendChild(resumoTopo);
  const ultimos = document.createElement("div");
  ultimos.className = "ultimos-topo";
  function blocoUltimos(titulo, itens, comBanco) {
    if (!itens || !itens.length) return "";
    let html = '<p class="ultimos-titulo">' + titulo + '</p>';
    itens.forEach(function (l) {
      html += '<div class="resumo-linha"><span>' + l.data + ' — ' +
        (comBanco && l.banco ? l.banco + ' · ' : '') + l.historico + '</span>' +
        '<strong' + (l.valor < 0 ? ' class="negativo"' : '') + '>' + reais(l.valor) + '</strong></div>';
    });
    return html;
  }
  ultimos.innerHTML = blocoUltimos("Últimos lançamentos", estado.ultimosExtrato, true) +
    blocoUltimos("Últimos do cartão de crédito", estado.ultimosCartao, false);
  if (ultimos.innerHTML) caixa.appendChild(ultimos);
  bancosAtuais().forEach(function (banco) {
    const div = document.createElement("div");
    div.className = "saldo " + classeBanco(banco);
    const nome = document.createElement("p"); nome.className = "nome";
    nome.textContent = nomeBanco(banco);
    const valor = document.createElement("p");
    valor.className = "valor" + (s[banco] < 0 ? " negativo" : "");
    valor.textContent = reais(s[banco]);
    div.append(nome, valor);
    caixa.appendChild(div);
  });
  const ul = document.getElementById("lista-lancamentos");
  ul.innerHTML = "";
  estado.lancamentos.slice(-15).reverse().forEach(function (l) {
    const li = document.createElement("li");
    const tag = document.createElement("span");
    tag.className = "banco-tag " + classeBanco(l.banco);
    tag.textContent = l.banco + " ";
    const texto = document.createElement("span");
    texto.textContent = dataBR(l.data) + " — " + l.historico;
    const valor = document.createElement("span");
    valor.className = "valor-lanc" + (l.valor < 0 ? " negativo" : "");
    valor.textContent = reais(l.valor);
    li.append(tag, texto, valor);
    ul.appendChild(li);
  });
  if (estado.lancamentos.length === 0) {
    ul.innerHTML = '<li class="vazio">Nenhum lançamento ainda. Os saldos começam em zero aqui; sincronize ou lance para começar.</li>';
  }
  const resumo = document.getElementById("cartao-resumo");
  if (resumo && estado.cartaoPlanilha) {
    let fatura = estado.cartaoPlanilha.fatura;
    estado.fila.forEach(function (item) { if (item.tipo === "cartao") fatura += item.valor; });
    resumo.innerHTML = '<span class="linha-numero"><span>Fatura aberta</span><strong>' + reais(fatura) + '</strong></span>' +
      '<span class="linha-numero"><span>Limite disponível</span><strong>' + reais(estado.cartaoPlanilha.limite) + '</strong></span>';
    const campoLimite = document.getElementById("limite-cartao");
    if (campoLimite && document.activeElement !== campoLimite) {
      campoLimite.value = estado.cartaoPlanilha.limite.toFixed(2);
    }
  }
  const chequeResumo = document.getElementById("cheque-resumo");
  if (chequeResumo && estado.chequePlanilha) {
    const c = estado.chequePlanilha;
    chequeResumo.innerHTML = '<span class="linha-numero"><span>Cheque especial — limite</span><strong>' + reais(c.limite) + '</strong></span>' +
      '<span class="linha-numero"><span>usado</span><strong>' + reais(c.usado) + '</strong></span>' +
      '<span class="linha-numero"><span>sobrou</span><strong>' + reais(c.sobrou) + '</strong></span>';
    chequeResumo.className = "ajuda" + (c.sobrou < 0 ? " negativo" : "");
    const campoCheque = document.getElementById("limite-cheque");
    if (campoCheque && document.activeElement !== campoCheque) {
      campoCheque.value = c.limite.toFixed(2);
    }
  }
  const plan = estado.planejamentoPlanilha;
  const planResumo = document.getElementById("planejamento-resumo");
  const planTabela = document.getElementById("tabela-planejamento");
  if (planResumo && plan && planTabela) {
    planResumo.textContent = "Aqui é só para olhar; lançar continua na planilha.";
    planTabela.innerHTML = "";
    const tabela = document.createElement("table");
    tabela.className = "tabela";
    function linhaPlan(rotulo, valor, total) {
      const tr = document.createElement("tr");
      if (total) tr.className = "total";
      const td1 = document.createElement("td"); td1.textContent = rotulo;
      const td2 = document.createElement("td");
      td2.className = "valor" + (valor < 0 ? " negativo" : "");
      td2.textContent = reais(valor);
      tr.append(td1, td2);
      tabela.appendChild(tr);
    }
    const cab = document.createElement("tr");
    const th1 = document.createElement("th"); th1.textContent = "O que foi";
    const th2 = document.createElement("th"); th2.className = "valor"; th2.textContent = "Valor";
    cab.append(th1, th2); tabela.appendChild(cab);
    plan.itens.forEach(function (item) { linhaPlan(item.historico, item.valor, false); });
    linhaPlan("Total que entra", plan.entra, true);
    linhaPlan("Total que sai", -Math.abs(plan.sai), true);
    linhaPlan("Sobra (entra − sai)", plan.sobra, true);
    planTabela.appendChild(tabela);
  }
  const parc = estado.parcelamentosPlanilha;
  const parcResumo = document.getElementById("parcelamentos-resumo");
  const parcLista = document.getElementById("lista-parcelamentos");
  if (parcResumo && parc && parcLista) {
    parcResumo.innerHTML = '<span class="linha-numero"><span>Total por mês</span><strong>' + reais(parc.totalMes) + '</strong></span>' +
      '<span class="linha-numero"><span>Falta pagar (total)</span><strong>' + reais(parc.faltaTotal) + '</strong></span>';
    parcLista.innerHTML = "";
    parc.itens.forEach(function (p) {
      const div = document.createElement("div");
      div.className = "cartao-item";
      div.innerHTML = '<div class="cartao-topo"><strong class="cartao-titulo"></strong>' +
        '<span class="selo' + (String(p.situacao).toLowerCase().indexOf("pagando") >= 0 ? "" : " selo-ok") + '"></span></div>' +
        '<span class="linha-numero"><span>Parcela</span><strong>' + reais(p.valorParcela) + ' · ' + p.parcelaAtual + '</strong></span>' +
        '<span class="linha-numero"><span>Falta pagar</span><strong>' + reais(p.faltaPagar) + '</strong></span>' +
        '<span class="linha-numero"><span>Termina em</span><strong>' + p.terminaEm + '</strong></span>';
      div.querySelector(".cartao-titulo").textContent = p.descricao;
      div.querySelector(".selo").textContent = p.situacao;
      parcLista.appendChild(div);
    });
    if (!parc.itens.length) parcLista.innerHTML = '<p class="vazio">Nenhum parcelamento na planilha.</p>';
  }
  const transf = estado.transferenciasPlanilha;
  const transfResumo = document.getElementById("transferencias-resumo");
  const transfTabela = document.getElementById("tabela-transferencias");
  if (transfResumo && transf && transfTabela) {
    transfResumo.textContent = "Líquido positivo recebe, negativo manda. Aqui é só para olhar.";
    transfTabela.innerHTML = "";
    const tabela = document.createElement("table");
    tabela.className = "tabela";
    const cab = document.createElement("tr");
    const th1 = document.createElement("th"); th1.textContent = "Banco";
    const th2 = document.createElement("th"); th2.className = "valor"; th2.textContent = "Líquido";
    cab.append(th1, th2); tabela.appendChild(cab);
    transf.bancos.forEach(function (b) {
      const tr = document.createElement("tr");
      const td1 = document.createElement("td"); td1.textContent = nomeBanco(b.nome);
      const td2 = document.createElement("td");
      td2.className = "valor" + (b.liquido < 0 ? " negativo" : "");
      td2.textContent = reais(b.liquido);
      tr.append(td1, td2); tabela.appendChild(tr);
    });
    transf.itens.forEach(function (item) {
      const tr = document.createElement("tr");
      const td1 = document.createElement("td");
      td1.textContent = item.rota + " — " + item.historico;
      const td2 = document.createElement("td");
      td2.className = "valor" + (item.valor < 0 ? " negativo" : "");
      td2.textContent = reais(item.valor);
      tr.append(td1, td2); tabela.appendChild(tr);
    });
    if (transf.itens.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 2;
      td.textContent = "Nenhuma transferência programada no planejamento.";
      tr.appendChild(td); tabela.appendChild(tr);
    }
    transfTabela.appendChild(tabela);
  }
  // Bancos: opções dos formulários e lista com excluir
  ["lanc-banco", "lanc-destino"].forEach(function (id) {
    const select = document.getElementById(id);
    if (!select) return;
    const atual = select.value;
    select.innerHTML = "";
    bancosAtuais().forEach(function (banco) {
      const op = document.createElement("option");
      op.value = banco; op.textContent = nomeBanco(banco);
      select.appendChild(op);
    });
    if (bancosAtuais().indexOf(atual) >= 0) select.value = atual;
  });
  const listaBancos = document.getElementById("lista-bancos");
  if (listaBancos) {
    listaBancos.innerHTML = "";
    bancosAtuais().forEach(function (banco) {
      const li = document.createElement("li");
      const texto = document.createElement("span");
      texto.textContent = nomeBanco(banco);
      const excluir = document.createElement("button");
      excluir.type = "button";
      excluir.textContent = "Excluir";
      excluir.addEventListener("click", function () {
        if (bancosAtuais().length <= 1) { alert("Precisa ficar pelo menos um banco."); return; }
        if (!confirm("Excluir " + nomeBanco(banco) + " do app? Não apaga nada da planilha.")) return;
        estado.bancos = bancosAtuais().filter(function (b) { return b !== banco; });
        salvar(); desenharFinancas();
      });
      li.append(texto, excluir);
      listaBancos.appendChild(li);
    });
  }
}
document.getElementById("form-banco").addEventListener("submit", function (ev) {
  ev.preventDefault();
  const nome = document.getElementById("banco-nome").value.trim().toUpperCase();
  if (!nome) { alert("Escreva o nome do banco."); return; }
  if (bancosAtuais().indexOf(nome) >= 0) { alert("Esse banco já está no app."); return; }
  estado.bancos = bancosAtuais().concat([nome]);
  document.getElementById("banco-nome").value = "";
  salvar(); desenharFinancas();
});
document.getElementById("form-cartao").addEventListener("submit", function (ev) {
  ev.preventDefault();
  const tipo = document.getElementById("cartao-tipo").value;
  const valor = parseFloat(document.getElementById("cartao-valor").value.replace(",", "."));
  const historico = document.getElementById("cartao-historico").value.trim() ||
    (tipo === "compra" ? "Compra no cartão" : "Pagamento da fatura");
  if (!valor || valor <= 0) { alert("Escreva um valor maior que zero."); return; }
  // Na planilha: compra +, pagamento − (guia CARTÃO DE CRÉDITO).
  enfileirar({ tipo: "cartao", data: hojeISO(), historico: historico,
    valor: tipo === "compra" ? valor : -valor });
  document.getElementById("cartao-valor").value = "";
  document.getElementById("cartao-historico").value = "";
  salvar(); desenharFinancas();
  alert("Guardado. Vai para a planilha na próxima sincronização.");
});
document.getElementById("form-limites").addEventListener("submit", function (ev) {
  ev.preventDefault();
  const limiteCartao = parseFloat(document.getElementById("limite-cartao").value.replace(",", "."));
  const limiteCheque = parseFloat(document.getElementById("limite-cheque").value.replace(",", "."));
  if (!isNaN(limiteCartao) && limiteCartao >= 0) {
    enfileirar({ tipo: "limite-cartao", valor: limiteCartao });
    if (estado.cartaoPlanilha) estado.cartaoPlanilha.limite = limiteCartao;
  }
  if (!isNaN(limiteCheque) && limiteCheque >= 0) {
    enfileirar({ tipo: "limite-cheque", valor: limiteCheque });
    if (estado.chequePlanilha) {
      estado.chequePlanilha.limite = limiteCheque;
      estado.chequePlanilha.sobrou = limiteCheque - estado.chequePlanilha.usado;
    }
  }
  salvar(); desenharFinancas(); desenharFila();
  alert("Limites guardados. Vão para as células da planilha na próxima sincronização.");
});
document.getElementById("lanc-tipo").addEventListener("change", function (ev) {
  document.getElementById("campo-destino").hidden = ev.target.value !== "transferencia";
});
document.getElementById("form-lancamento").addEventListener("submit", function (ev) {
  ev.preventDefault();
  const tipo = document.getElementById("lanc-tipo").value;
  const banco = document.getElementById("lanc-banco").value;
  const destino = document.getElementById("lanc-destino").value;
  const valor = parseFloat(document.getElementById("lanc-valor").value.replace(",", "."));
  const historico = document.getElementById("lanc-historico").value.trim() || "(sem descrição)";
  if (!valor || valor <= 0) { alert("Escreva um valor maior que zero."); return; }
  if (tipo === "transferencia" && banco === destino) { alert("A transferência precisa ir para outro banco."); return; }
  const hoje = hojeISO();
  if (tipo === "entrada") {
    estado.lancamentos.push({ id: novoId(), data: hoje, banco: banco, historico: historico, valor: valor });
    enfileirar({ tipo: "financa", data: hoje, banco: banco, historico: historico, valor: valor });
  } else if (tipo === "saida") {
    estado.lancamentos.push({ id: novoId(), data: hoje, banco: banco, historico: historico, valor: -valor });
    enfileirar({ tipo: "financa", data: hoje, banco: banco, historico: historico, valor: -valor });
  } else {
    estado.lancamentos.push({ id: novoId(), data: hoje, banco: banco, historico: "Transferência para " + destino + " — " + historico, valor: -valor });
    estado.lancamentos.push({ id: novoId(), data: hoje, banco: destino, historico: "Transferência de " + banco + " — " + historico, valor: valor });
    enfileirar({ tipo: "financa", data: hoje, banco: banco + " → " + destino, historico: historico, valor: valor });
  }
  document.getElementById("lanc-valor").value = "";
  document.getElementById("lanc-historico").value = "";
  salvar(); desenharFinancas();
});

/* ---------- backup exportar / importar ---------- */
document.getElementById("btn-exportar").addEventListener("click", function () {
  const conteudo = JSON.stringify({ app: "meu-dia-julio", exportadoEm: new Date().toISOString(), estado: estado }, null, 2);
  const blob = new Blob([conteudo], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "backup-meu-dia-" + hojeISO() + ".json";
  a.click();
  URL.revokeObjectURL(a.href);
});
document.getElementById("input-importar").addEventListener("change", function (ev) {
  const arquivo = ev.target.files[0];
  if (!arquivo) return;
  arquivo.text().then(function (texto) {
    try {
      const dados = JSON.parse(texto);
      const novo = dados.estado || dados;
      if (!novo || !Array.isArray(novo.tarefas)) throw new Error("formato");
      if (!confirm("Importar este backup? Ele substitui os dados que estão neste aparelho.")) return;
      estado = Object.assign(estadoInicial(), novo);
      migrarEstado();
      salvar(); desenharTudo();
      alert("Backup importado.");
    } catch (e) {
      alert("Não consegui ler esse arquivo. Confira se é o backup do app.");
    }
  });
});

/* ---------- configuração do Google ---------- */
document.getElementById("config-client-id").value = estado.config.clientId || "";
document.getElementById("form-config").addEventListener("submit", function (ev) {
  ev.preventDefault();
  estado.config.clientId = document.getElementById("config-client-id").value.trim();
  salvar();
  alert(estado.config.clientId ? "Client ID salvo neste aparelho." : "Client ID apagado. O app segue offline.");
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
function contarLancamentosIguais(linhas, item) {
  return (linhas || []).slice(5).filter(function (linha) {
    if (item.tipo === "financa") {
      return String(linha[0] || "").trim() === dataBR(item.data) &&
        String(linha[1] || "").trim().toUpperCase() === String(item.banco || "").trim().toUpperCase() &&
        String(linha[2] || "").trim() === String(item.historico || "").trim() &&
        centavos(valorPlanilha(linha[3])) === centavos(item.valor);
    }
    return String(linha[5] || "").trim() === dataBR(item.data) &&
      String(linha[6] || "").trim() === String(item.historico || "").trim() &&
      centavos(valorPlanilha(linha[7])) === centavos(item.valor);
  }).length;
}
async function enviarLancamentoFinanceiro(item) {
  // A guia é a do mês do lançamento, não a do mês da sincronização.
  const guia = guiaDaData(item.data);
  const faixaLeitura = guia + "!A:H";
  const antes = await lerPlanilha(FONTES.financas, faixaLeitura);
  const iguaisAgora = contarLancamentosIguais(antes.values || [], item);
  if (typeof item.baseIguais !== "number") {
    // Guarda a contagem antes da primeira tentativa. Se a resposta se perder
    // depois de a linha entrar, a próxima sincronização percebe e não repete.
    item.baseIguais = iguaisAgora;
    salvar();
  } else if (iguaisAgora > item.baseIguais) {
    return; // já entrou numa tentativa anterior; não duplicar
  }
  if (item.tipo === "financa") {
    await acrescentarLinha(FONTES.financas, guia + "!A:D",
      [dataBR(item.data), item.banco, item.historico, item.valor]);
  } else {
    await acrescentarLinha(FONTES.financas, guia + "!F:H",
      [dataBR(item.data), item.historico, item.valor]);
  }
}

async function sincronizar() {
  if (window.__meuDiaBloqueado) return;
  const status = document.getElementById("sync-status");
  if (!navigator.onLine) { status.textContent = "Sem internet agora. A fila continua guardada aqui."; return; }
  if (!estado.config.clientId) {
    status.textContent = "Falta configurar o Google: abra “Configurar o Google” aqui embaixo e cole o seu Client ID. O passo a passo está no README.";
    return;
  }
  status.textContent = "Sincronizando…";
  const falhas = [];
  window.__falhasSync = falhas;
  try {
    await pedirToken();

    // 1) Enviar a fila (Diário e Finanças por acréscimo; tarefas novas)
    const restantes = estado.fila.slice();
    for (const item of estado.fila.slice()) {
      try {
        if (item.tipo === "dose") {
          await acrescentarLinha(FONTES.diario, "Registro de Medicação!B:G",
            [dataBR(item.data), item.medicacao || "Carbamazepina", item.horarioPrevisto, item.horarioRegistrado, "Tomado", "Registrado no app offline"]);
        } else if (item.tipo === "sintoma") {
          await acrescentarLinha(FONTES.diario, "Diário de Sintomas!A:D",
            [dataBR(item.data), item.hora, item.texto, "Registrado no app offline"]);
        } else if (item.tipo === "financa") {
          await enviarLancamentoFinanceiro(item);
        } else if (item.tipo === "nota") {
          // Todas as notas vão para o documento NOTAS dele no Google Docs.
          const docId = "1md_DhQ_k_tCtYgsvn9t_1S8uf5IKibJz-Z-WfOISes0";
          const doc = await chamarGoogle("https://docs.googleapis.com/v1/documents/" + docId, {});
          const conteudo = (doc.body && doc.body.content) || [];
          const fim = conteudo.length ? (conteudo[conteudo.length - 1].endIndex || 2) : 2;
          await chamarGoogle("https://docs.googleapis.com/v1/documents/" + docId + ":batchUpdate", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ requests: [{ insertText: {
              location: { index: Math.max(1, fim - 1) },
              text: "\n" + dataBR(item.data) + " — " + item.titulo + "\n" + item.texto + "\n"
            } }] })
          });
          const local = (estado.notas || []).find(n => n.id === item.notaId);
          if (local) local.noDocs = true;
        } else if (item.tipo === "apagar-nota") {
          const docId = "1md_DhQ_k_tCtYgsvn9t_1S8uf5IKibJz-Z-WfOISes0";
          const bloco = "\n" + dataBR(item.data) + " — " + item.titulo + "\n" + item.texto + "\n";
          await chamarGoogle("https://docs.googleapis.com/v1/documents/" + docId + ":batchUpdate", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ requests: [{ replaceAllText: {
              containsText: { text: bloco, matchCase: true }, replaceText: ""
            } }] })
          });
        } else if (item.tipo === "solicitacao") {
          await acrescentarLinha(FONTES.solicitacoes, "Solicitações!B:I",
            [item.protocolo, dataBR(item.data), item.quem, item.tipoSol, "", item.resumo, "Não", ""]);
        } else if (item.tipo === "orcamento") {
          await acrescentarLinha(FONTES.orcamentos, "Orçamentos!A:F",
            [dataBR(item.data), item.oque, item.onde, item.valor, item.status, item.obs]);
        } else if (item.tipo === "tema-caixa") {
          const rcx = await lerPlanilha(FONTES.postagens, "CAIXA ENTRADA!C:C");
          const jaNaCaixa = (rcx.values || []).some(function (l) {
            return (l[0] || "").trim() === item.tema;
          });
          if (!jaNaCaixa) await acrescentarLinha(FONTES.postagens, "CAIXA ENTRADA!C:C", [item.tema]);
        } else if (item.tipo === "postagem-mover" || item.tipo === "postagem-status") {
          // Edição feita pelo Júlio no app: a planilha POSTAGENS continua principal.
          // Acha a linha pelo título exato antes de escrever, para não mexer na linha errada.
          if (item.tipo === "postagem-mover") {
            const rc = await lerPlanilha(FONTES.postagens, "CAIXA ENTRADA!C:C");
            const linhasC = rc.values || [];
            for (let i = 0; i < linhasC.length; i++) {
              if ((linhasC[i][0] || "").trim() === item.titulo) {
                await gravarCelula(FONTES.postagens, "CAIXA ENTRADA!C" + (i + 1), "");
              }
            }
            const rp2 = await lerPlanilha(FONTES.postagens, "PROG. POST.!C:G");
            const jaExiste = (rp2.values || []).some(function (l) {
              return (l[1] || "").trim() === item.titulo;
            });
            if (!jaExiste) {
              await acrescentarLinha(FONTES.postagens, "PROG. POST.!C:G",
                [item.disciplina || "", item.titulo, item.dataTexto || "", item.status, item.hora || ""]);
            }
          } else {
            const rp = await lerPlanilha(FONTES.postagens, "PROG. POST.!C:G");
            const linhasP = rp.values || [];
            let achou = false;
            for (let i = 0; i < linhasP.length; i++) {
              if ((linhasP[i][1] || "").trim() === item.titulo) {
                await gravarCelula(FONTES.postagens, "PROG. POST.!F" + (i + 1), item.status);
                if (item.dataTexto) await gravarCelula(FONTES.postagens, "PROG. POST.!E" + (i + 1), item.dataTexto);
                if (item.hora) await gravarCelula(FONTES.postagens, "PROG. POST.!G" + (i + 1), item.hora);
                achou = true; break;
              }
            }
            if (!achou) throw new Error("Tema não encontrado na planilha: " + item.titulo);
          }
        } else if (item.tipo === "limite-cartao") {
          await gravarCelula(FONTES.financas, guiaDoMes() + "!E3", item.valor);
        } else if (item.tipo === "limite-cheque") {
          // O limite vale para os meses da planilha nova (coluna F, linha 3).
          for (const guia of MESES_GUIA) {
            await gravarCelula(FONTES.financas, guia + "!F3", item.valor);
          }
        } else if (item.tipo === "parcelamento-novo") {
          await acrescentarLinha(FONTES.financas, "PARCELAMENTOS!A:D",
            [item.descricao, item.valorParcela, item.totalParcelas, item.primeiraParcela]);
        } else if (item.tipo === "cartao") {
          await enviarLancamentoFinanceiro(item);
        } else if (item.tipo === "tarefa-nova") {
          const listaId = await pegarListaTarefas();
          const corpo = { title: item.texto };
          if (item.data) corpo.due = item.data + "T00:00:00.000Z";
          const criada = await criarTarefaGoogle(listaId, corpo);
          const local = estado.tarefas.find(t => t.id === item.tarefaId);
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
            const criada = await criarTarefaGoogle(listaId, { title: item.texto }, mae.googleId);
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
            await chamarGoogle("https://tasks.googleapis.com/tasks/v1/lists/" + listaId + "/tasks/" + googleId,
              { method: "PATCH", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: item.feita ? "completed" : "needsAction" }) });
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
            await chamarGoogle("https://tasks.googleapis.com/tasks/v1/lists/" + listaId + "/tasks/" + googleId,
              { method: "PATCH", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ due: item.data + "T00:00:00.000Z" }) });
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
            await chamarGoogle(
              "https://www.googleapis.com/calendar/v3/calendars/primary/events/" + googleId,
              { method: "PATCH", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  start: { dateTime: inicio.toISOString(), timeZone: "America/Recife" },
                  end: { dateTime: fim.toISOString(), timeZone: "America/Recife" }
                }) });
          }
        } else if (item.tipo === "compromisso-novo") {
          const inicio = new Date(item.data + "T" + item.hora + ":00");
          const fim = new Date(inicio.getTime() + 60 * 60 * 1000);
          const evento = await chamarGoogle(
            "https://www.googleapis.com/calendar/v3/calendars/primary/events",
            { method: "POST", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                summary: item.texto,
                start: { dateTime: inicio.toISOString(), timeZone: "America/Recife" },
                end: { dateTime: fim.toISOString(), timeZone: "America/Recife" }
              }) });
          const local = estado.compromissos.find(c => c.id === item.compromissoId);
          if (local) local.googleId = evento.id;
        }
        const indice = restantes.findIndex(function (x) { return x.id === item.id; });
        if (indice >= 0) restantes.splice(indice, 1);
        estado.fila = restantes.slice();
        salvar(); desenharFila();
      } catch (e) {
        // Fica na fila, exatamente como estava, para a próxima tentativa.
        estado.fila = restantes.slice();
        salvar(); desenharFila();
      }
    }
    estado.fila = restantes;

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
    // Finanças: saldos reais da planilha Finanças — mês a mês, guia do mês
    // (data, banco, histórico, valor). Transferência vem como "ITAÚ → INTER"
    // com valor positivo uma vez só: sai da origem, entra no destino.
    (async function () { try {
      const r = await lerPlanilha(FONTES.financas, guiaDoMes() + "!A:H");
      const s = {};
      bancosAtuais().forEach(function (b) { s[b] = 0; });
      (r.values || []).slice(5).forEach(function (linha) { // lançamentos a partir da linha 6; cabeçalho fora
        const banco = (linha[1] || "").trim().toUpperCase();
        const valor = valorPlanilha(linha[3]);
        if (!banco || !valor) return;
        if (banco.indexOf("→") >= 0) {
          const partes = banco.split("→").map(function (p) { return p.trim(); });
          if (!s.hasOwnProperty(partes[0])) s[partes[0]] = 0;
          if (!s.hasOwnProperty(partes[1])) s[partes[1]] = 0;
          s[partes[0]] -= Math.abs(valor);
          s[partes[1]] += Math.abs(valor);
        } else {
          if (!s.hasOwnProperty(banco)) s[banco] = 0;
          s[banco] += valor;
        }
      });
      estado.saldosPlanilha = s;
      estado.ultimosExtrato = (r.values || []).slice(5)
        .filter(function (l) { return l[0] && l[2]; })
        .slice(-8).reverse()
        .map(function (l) { return { data: l[0], banco: (l[1] || "").trim(), historico: l[2], valor: valorPlanilha(l[3]) }; });
      const topo = (r.values || [])[2] || [];
      estado.saldoContaPlanilha = valorPlanilha(topo[2]);
      const limiteCheque = valorPlanilha(topo[5]);
      const sobrouCheque = valorPlanilha(topo[6]);
      estado.chequePlanilha = { usado: Math.max(0, limiteCheque - sobrouCheque),
        limite: limiteCheque, sobrou: sobrouCheque };
    } catch (e) { falhas.push(e.message); } })()
,
    // Cartão de crédito: fatura aberta e limite da guia do mês
    (async function () { try {
      const r = await lerPlanilha(FONTES.financas, guiaDoMes() + "!A:H");
      const linhas = r.values || [];
      estado.cartaoPlanilha = {
        fatura: valorPlanilha(linhas[2] && linhas[2][3]),
        limite: valorPlanilha(linhas[2] && linhas[2][4])
      };
      estado.ultimosCartao = linhas.slice(5)
        .filter(function (l) { return l[5] && l[6]; })
        .slice(-8).reverse()
        .map(function (l) { return { data: l[5], historico: l[6], valor: valorPlanilha(l[7]) }; });
    } catch (e) { falhas.push(e.message); } })()
,
    // Planejamento e Transferências: só leitura, direto das guias
    (async function () { try {
      const r = await lerPlanilha(FONTES.financas, "planejamento!A:F");
      const linhas = r.values || [];
      const totais = linhas[2] || [];
      estado.planejamentoPlanilha = {
        entra: valorPlanilha(totais[2]),
        sai: valorPlanilha(totais[3]),
        sobra: valorPlanilha(totais[4]),
        itens: linhas.slice(5)
          .filter(function (l) { return l[2] && valorPlanilha(l[3]); })
          .map(function (l) { return { historico: l[2], valor: valorPlanilha(l[3]) }; })
      };
    } catch (e) { falhas.push(e.message); } })(),
    // Postagens: planilha manda, app só lê (colunas C=disciplina D=tema E=data F=status G=hora)
    (async function () { try {
      const r = await lerPlanilha(FONTES.postagens, "PROG. POST.!C:G");
      const linhas = (r.values || []).filter(l => l[1]);
      if (linhas.length) {
        estado.postagens = linhas.map(l => ({
          id: novoId(), disciplina: (l[0] || "").trim(), titulo: l[1], data: "",
          status: (l[3] || "").trim().toUpperCase(), dataTexto: (l[2] || "").trim(), hora: (l[4] || "").trim()
        }));
      }
    } catch (e) { falhas.push(e.message); } })()
,
    // Caixa de entrada: ideias sem data, só leitura (coluna C = tema)
    (async function () { try {
      const r = await lerPlanilha(FONTES.postagens, "CAIXA ENTRADA!C:E");
      const temas = (r.values || [])
        .map(function (l) { return (l[0] || "").trim(); })
        .filter(function (t) { return t && t.toUpperCase().indexOf("TEMA") !== 0; });
      estado.caixaEntrada = temas; // última versão manda, mesmo vazia
    } catch (e) { falhas.push(e.message); } })()
,
    ]) { await passo; salvar(); desenharTudo(); }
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
        const med = estado.medicacoes.find(function (m) { return m.nome.toLowerCase() === nome; });
        const chave = (med ? med.id : nome) + "|" + previsto;
        if (!estado.doses[hoje][chave]) estado.doses[hoje][chave] = registrado;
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
    salvar(); desenharTudo();
    const hora = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
    status.textContent = falhas.length
      ? "Sincronizou às " + hora + ", mas " + falhas.length + " parte(s) falharam: " + falhas[0]
      : estado.fila.length === 0
        ? "Sincronizado às " + hora + ". Tudo num lugar só."
        : "Sincronizei às " + hora + "; " + estado.fila.length + " item(ns) ficaram na fila.";
  } catch (e) {
    status.textContent = "Não deu para sincronizar: " + e.message + " Nada foi apagado; a fila continua aqui.";
  }
}
document.getElementById("btn-sincronizar-topo").addEventListener("click", function () {
  const b = document.getElementById("btn-sincronizar-topo");
  b.textContent = "⟳ Sincronizando…";
  sincronizar().then(function () { b.textContent = "⟳ Sincronizar"; });
});
document.getElementById("btn-sincronizar").addEventListener("click", sincronizar);
window.addEventListener("online", function () { if (estado.config.clientId) sincronizar(); });
setTimeout(function () { if (navigator.onLine && estado.config.clientId && (!estado.ultimaSync || Date.now() - new Date(estado.ultimaSync).getTime() > 120000)) sincronizar(); }, 1500);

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
document.getElementById("form-solicitacao").addEventListener("submit", function (ev) {
  ev.preventDefault();
  const resumo = document.getElementById("sol-resumo").value.trim();
  if (!resumo) { alert("Escreva o resumo da solicitação."); return; }
  enfileirar({ tipo: "solicitacao", data: hojeISO(),
    protocolo: document.getElementById("sol-protocolo").value.trim(),
    quem: document.getElementById("sol-quem").value.trim(),
    tipoSol: document.getElementById("sol-tipo").value,
    resumo: resumo });
  document.getElementById("sol-protocolo").value = "";
  document.getElementById("sol-quem").value = "";
  document.getElementById("sol-resumo").value = "";
  salvar(); desenharFila();
  alert("Guardado. Vai para a planilha MINHAS SOLICITAÇÕES na próxima sincronização.");
});
function desenharOrcamentos() {
  const caixa = document.getElementById("tabela-orcamentos");
  if (!caixa || !estado.orcamentosPlanilha) return;
  caixa.innerHTML = "";
  if (estado.orcamentosPlanilha.length === 0) {
    caixa.innerHTML = '<p class="ajuda">Nenhum orçamento na planilha ainda.</p>';
    return;
  }
  const tabela = document.createElement("table");
  tabela.className = "tabela";
  const cab = document.createElement("tr");
  ["Data", "O que", "Onde", "Valor", "Status"].forEach(function (titulo) {
    const th = document.createElement("th"); th.textContent = titulo; cab.appendChild(th);
  });
  tabela.appendChild(cab);
  estado.orcamentosPlanilha.forEach(function (orc) {
    const tr = document.createElement("tr");
    [orc.data, orc.oque, orc.onde, reais(orc.valor), orc.status].forEach(function (valor) {
      const td = document.createElement("td"); td.textContent = valor || ""; tr.appendChild(td);
    });
    tabela.appendChild(tr);
  });
  caixa.appendChild(tabela);
}
document.getElementById("form-orcamento").addEventListener("submit", function (ev) {
  ev.preventDefault();
  const oque = document.getElementById("orc-oque").value.trim();
  const valor = parseFloat(document.getElementById("orc-valor").value.replace(",", "."));
  if (!oque) { alert("Escreva o que é o orçamento."); return; }
  enfileirar({ tipo: "orcamento", data: hojeISO(), oque: oque,
    onde: document.getElementById("orc-onde").value.trim(),
    valor: isNaN(valor) ? 0 : valor,
    status: document.getElementById("orc-status").value,
    obs: document.getElementById("orc-obs").value.trim() });
  ["orc-oque", "orc-onde", "orc-valor", "orc-obs"].forEach(function (id) {
    document.getElementById(id).value = "";
  });
  salvar(); desenharFila();
  alert("Guardado. Vai para a planilha Orçamentos na próxima sincronização.");
});
document.getElementById("form-parcelamento").addEventListener("submit", function (ev) {
  ev.preventDefault();
  const descricao = document.getElementById("parc-descricao").value.trim();
  const valor = parseFloat(document.getElementById("parc-valor").value.replace(",", "."));
  const total = parseInt(document.getElementById("parc-total").value, 10);
  const mes = document.getElementById("parc-mes").value;
  if (!descricao || !valor || !total || !mes) { alert("Preencha descrição, valor da parcela, total de parcelas e mês da 1ª parcela."); return; }
  const meses = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
  const partes = mes.split("-");
  const primeira = meses[parseInt(partes[1], 10) - 1] + "/" + partes[0];
  enfileirar({ tipo: "parcelamento-novo", descricao: descricao, valorParcela: valor,
    totalParcelas: total, primeiraParcela: primeira });
  document.getElementById("parc-descricao").value = "";
  document.getElementById("parc-valor").value = "";
  document.getElementById("parc-total").value = "";
  salvar(); desenharFila();
  alert("Guardado. Vai para a planilha PARCELAMENTOS na próxima sincronização; parcela atual, falta pagar e término calculam lá.");
});
document.getElementById("form-caixa").addEventListener("submit", function (ev) {
  ev.preventDefault();
  const tema = document.getElementById("novo-tema-caixa").value.trim();
  if (!tema) return;
  estado.caixaEntrada = estado.caixaEntrada || [];
  estado.caixaEntrada.push(tema);
  enfileirar({ tipo: "tema-caixa", tema: tema });
  document.getElementById("novo-tema-caixa").value = "";
  salvar(); desenharPostagens(); desenharFila();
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
      t.feita = true; salvar(); desenharTudo();
      enfileirar({ tipo: "tarefa-feita", tarefaId: t.id, texto: t.texto, feita: true, googleId: t.googleId || null });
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
function desenharTudo() {
  desenharResumo();
  desenharCabecalho();
  desenharCompromissos();
  desenharTarefas();
  desenharPrazos();
  desenharTrilha();
  desenharPostagens();
  desenharDiario();
  desenharFinancas();
  desenharNotas();
  desenharSolicitacoes();
  desenharOrcamentos();
  desenharOndeParei();
  desenharPedagogico();
  desenharFila();
}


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
    texto.textContent = dataBR(nota.data) + " — " + nota.titulo +
      (nota.noDocs ? " (no Google Docs)" : " (esperando sincronizar)");
    const apagar = document.createElement("button");
    apagar.type = "button";
    apagar.textContent = "Apagar";
    apagar.addEventListener("click", function () {
      if (!confirm("Apagar esta nota do app e do documento NOTAS?")) return;
      estado.notas = (estado.notas || []).filter(n => n.id !== nota.id);
      estado.fila = estado.fila.filter(item => !(item.tipo === "nota" && item.notaId === nota.id));
      if (nota.noDocs) {
        enfileirar({ tipo: "apagar-nota", data: nota.data, titulo: nota.titulo, texto: nota.texto });
      }
      salvar(); desenharNotas(); desenharFila();
    });
    li.append(texto, apagar);
    ul.appendChild(li);
  });
  if (!estado.notas || estado.notas.length === 0) {
    ul.innerHTML = '<li class="vazio">Nenhuma nota ainda.</li>';
  }
}
document.getElementById("form-nota").addEventListener("submit", function (ev) {
  ev.preventDefault();
  const titulo = document.getElementById("nota-titulo").value.trim() || "Nota sem título";
  const texto = document.getElementById("nota-texto").value.trim();
  if (!texto) { alert("Escreva a nota antes de guardar."); return; }
  const nota = { id: novoId(), data: hojeISO(), titulo: titulo, texto: texto, noDocs: false };
  if (!Array.isArray(estado.notas)) estado.notas = [];
  estado.notas.push(nota);
  enfileirar({ tipo: "nota", notaId: nota.id, data: nota.data, titulo: titulo, texto: texto });
  document.getElementById("nota-titulo").value = "";
  document.getElementById("nota-texto").value = "";
  salvar(); desenharNotas(); desenharFila();
});
document.getElementById("nova-tarefa-data").value = hojeISO();
document.getElementById("compromisso-data").value = hojeISO();
desenharTudo();

/* ---------- funcionar offline (service worker) ---------- */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("sw.js").catch(function () { /* segue sem instalar */ });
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
  function parar() { if (timer) { clearInterval(timer); timer = null; } }
  document.getElementById("pomodoro-iniciar").addEventListener("click", function () {
    if (timer) return;
    if (restante === 0) { restante = FOCO; bloco = 1; emPausa = false; }
    fase.textContent = emPausa ? "Pausa de 5 minutos." : "Bloco " + bloco + " de 3 — foco.";
    timer = setInterval(tick, 1000);
  });
  document.getElementById("pomodoro-pausar").addEventListener("click", function () {
    parar();
    fase.textContent = "Pausado. Quando voltar, toca em Começar.";
  });
  document.getElementById("pomodoro-zerar").addEventListener("click", function () {
    parar(); restante = FOCO; bloco = 1; emPausa = false;
    fase.textContent = "Pronto para começar";
    mostrar();
  });
  mostrar();
})();


/* ---------- Bloqueio do app: PIN + digital ----------
   Tranca local de abertura. Os dados continuam protegidos pelo Google;
   o PIN fica só neste aparelho, guardado como resumo (hash), nunca escrito. */
(function () {
  const CHAVE = "meu-dia-bloqueio-v1";
  const tela = document.getElementById("bloqueio");
  const erro = document.getElementById("bloqueio-erro");
  const btnDigital = document.getElementById("btn-digital");
  if (!tela) return;

  function ler() {
    try { return JSON.parse(localStorage.getItem(CHAVE) || "null"); } catch (e) { return null; }
  }
  function gravar(cfg) {
    if (cfg) localStorage.setItem(CHAVE, JSON.stringify(cfg));
    else localStorage.removeItem(CHAVE);
    desenharStatus();
  }
  function bytesAleatorios(n) {
    const b = new Uint8Array(n); crypto.getRandomValues(b); return b;
  }
  function paraBase64Url(bytes) {
    let s = ""; bytes.forEach(function (b) { s += String.fromCharCode(b); });
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function deBase64Url(texto) {
    const s = atob(texto.replace(/-/g, "+").replace(/_/g, "/"));
    const b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    return b;
  }
  async function resumoPin(pin, salt) {
    const dados = new TextEncoder().encode(salt + ":" + pin);
    if (crypto.subtle && crypto.subtle.digest) {
      const hash = await crypto.subtle.digest("SHA-256", dados);
      return paraBase64Url(new Uint8Array(hash));
    }
    let h = 0;
    dados.forEach(function (b) { h = ((h << 5) - h + b) | 0; });
    return "simples-" + h;
  }
  function desenharStatus() {
    const el = document.getElementById("bloqueio-status");
    if (!el) return;
    const cfg = ler();
    el.textContent = !cfg || !cfg.pinHash
      ? "Bloqueio desligado. Crie um PIN para ligar."
      : "Bloqueio ligado com PIN" + (cfg.credId ? " e digital neste aparelho." : ". Digital ainda não ativada neste aparelho.");
  }
  function bloquear() {
    const cfg = ler();
    if (!cfg || !cfg.pinHash) return;
    window.__meuDiaBloqueado = true;
    erro.textContent = "";
    document.getElementById("pin-desbloquear").value = "";
    btnDigital.hidden = !cfg.credId;
    tela.hidden = false;
    setTimeout(function () { document.getElementById("pin-desbloquear").focus(); }, 50);
  }
  function desbloquear() {
    window.__meuDiaBloqueado = false;
    tela.hidden = true;
    erro.textContent = "";
  }
  async function conferirPin(pin) {
    const cfg = ler();
    if (!cfg || !cfg.pinHash) return false;
    return (await resumoPin(pin, cfg.salt)) === cfg.pinHash;
  }
  async function pedirPin(rotulo) {
    const pin = prompt(rotulo + "\nPIN de 4 números:");
    if (pin === null) return null;
    if (!/^\d{4}$/.test(pin.trim())) { alert("O PIN precisa ter exatamente 4 números."); return null; }
    return pin.trim();
  }

  document.getElementById("form-desbloquear").addEventListener("submit", async function (ev) {
    ev.preventDefault();
    const pin = document.getElementById("pin-desbloquear").value.trim();
    if (await conferirPin(pin)) desbloquear();
    else erro.textContent = "PIN não confere. Tente de novo ou use a digital.";
  });

  async function usarDigital() {
    const cfg = ler();
    if (!cfg || !cfg.credId || !navigator.credentials) return;
    try {
      await navigator.credentials.get({ publicKey: {
        challenge: bytesAleatorios(32),
        allowCredentials: [{ type: "public-key", id: deBase64Url(cfg.credId) }],
        userVerification: "required",
        timeout: 60000
      }});
      desbloquear();
    } catch (e) {
      erro.textContent = "A digital não foi confirmada. Use o PIN.";
    }
  }
  btnDigital.addEventListener("click", usarDigital);

  document.getElementById("btn-criar-pin").addEventListener("click", async function () {
    const cfg = ler();
    if (cfg && cfg.pinHash) {
      const atual = await pedirPin("Para trocar, digite o PIN atual.");
      if (!atual || !(await conferirPin(atual))) { alert("PIN atual não confere. Nada foi trocado."); return; }
    }
    const novo = await pedirPin("Crie o PIN do app. Escolha um que você lembre.");
    if (!novo) return;
    const repetir = await pedirPin("Digite o PIN novo de novo, para confirmar.");
    if (repetir !== novo) { alert("Os PINs não bateram. Nada foi guardado."); return; }
    const salt = paraBase64Url(bytesAleatorios(16));
    const novoCfg = cfg || {};
    novoCfg.salt = salt;
    novoCfg.pinHash = await resumoPin(novo, salt);
    gravar(novoCfg);
    alert("PIN guardado. O bloqueio já está ligado; ele pede o PIN ao abrir o app.");
  });

  document.getElementById("btn-ativar-digital").addEventListener("click", async function () {
    const cfg = ler();
    if (!cfg || !cfg.pinHash) { alert("Primeiro crie o PIN. A digital entra como segundo jeito de abrir."); return; }
    if (!window.PublicKeyCredential || !navigator.credentials) {
      alert("Este aparelho/navegador não ofereceu a digital para o app. O PIN continua valendo."); return;
    }
    try {
      const cred = await navigator.credentials.create({ publicKey: {
        challenge: bytesAleatorios(32),
        rp: { name: "Meu dia" },
        user: { id: bytesAleatorios(16), name: "julio", displayName: "Júlio" },
        pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required" },
        attestation: "none",
        timeout: 60000
      }});
      cfg.credId = paraBase64Url(new Uint8Array(cred.rawId));
      gravar(cfg);
      alert("Digital ativada neste aparelho. Ao abrir, você pode usar a digital ou o PIN.");
    } catch (e) {
      alert("A digital não foi ativada. Nada mudou; o PIN continua valendo.");
    }
  });

  document.getElementById("btn-bloquear-agora").addEventListener("click", function () {
    const cfg = ler();
    if (!cfg || !cfg.pinHash) { alert("Primeiro crie o PIN para ligar o bloqueio."); return; }
    bloquear();
  });

  document.getElementById("btn-desativar-bloqueio").addEventListener("click", async function () {
    const cfg = ler();
    if (!cfg || !cfg.pinHash) { alert("O bloqueio já está desligado."); return; }
    const pin = await pedirPin("Para desligar o bloqueio, digite o PIN.");
    if (!pin || !(await conferirPin(pin))) { alert("PIN não confere. O bloqueio continua ligado."); return; }
    if (!confirm("Desligar PIN e digital deste aparelho?")) return;
    gravar(null);
    desbloquear();
    alert("Bloqueio desligado neste aparelho.");
  });

  let saiuEm = 0;
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) saiuEm = Date.now();
    else if (saiuEm && Date.now() - saiuEm > 60000) bloquear();
  });

  desenharStatus();
  bloquear();
})();
