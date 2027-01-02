"use strict";
/* Teste isolado fictício v.191: Diário de sintomas — registro novo
   entra abaixo do anterior, como parágrafo separado com linha em
   branco, sem título próprio (título só a data); alterar um
   registro edita o texto mantendo a marca no fim, sem duplicar.
   Sem dados reais. */
const fs = require("fs"), path = require("path");
const base = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(base, "index.html"), "utf8");
const codigo = fs.readFileSync(path.join(base, "app.js"), "utf8");
const sw = fs.readFileSync(path.join(base, "sw.js"), "utf8");
let passou = 0, falhou = 0;
function ok(n, c, d) { if (c) { passou++; console.log(" PASSOU", n); } else { falhou++; console.log(" FALHOU", n, d || ""); } }
ok("1 versão 191 coerente cache", html.includes("v.191</span>") && sw.includes("meu-dia-julio-v191") && html.includes("app.js?v=191"));
ok("2 botão salvar alteração por registro", codigo.includes('"Salvar alteração"') && codigo.includes("registro-escrito-edicao"));
function trecho(ini, fim) { return codigo.slice(codigo.indexOf(ini), codigo.indexOf(fim, codigo.indexOf(ini))); }
// Documento fictício em memória: parágrafos com estilo.
let paras, planilha;
function montarDoc() {
  let idx = 1;
  return { revisionId: "rev-ficticia", body: { content: paras.map(function (p) {
    const inicio = idx; idx += p.texto.length + 1;
    return { startIndex: inicio, endIndex: idx, paragraph: {
      paragraphStyle: { namedStyleType: p.estilo, headingId: p.headingId || "" },
      elements: [{ textRun: { content: p.texto + "\n" } }] } };
  }) } };
}
function aplicarPedidos(pedidos) {
  pedidos.forEach(function (ped) {
    if (ped.insertText) {
      let pos = ped.insertText.endOfSegmentLocation ? null : ped.insertText.location.index;
      const novos = ped.insertText.text.split("\n");
      // último pedaço vazio = fim do último parágrafo inserido
      const lista = novos.slice(0, -1).map(function (t) { return { texto: t, estilo: "NORMAL_TEXT" }; });
      if (pos === null) { paras = paras.concat(lista); return; }
      let idx = 1, onde = paras.length;
      for (let i = 0; i < paras.length; i++) {
        const fim = idx + paras[i].texto.length + 1;
        if (pos <= idx) { onde = i; break; }
        if (pos < fim) { onde = i + 1; break; }
        idx = fim;
      }
      paras.splice.apply(paras, [onde, 0].concat(lista));
    } else if (ped.deleteContentRange) {
      let idx = 1; const ini = ped.deleteContentRange.range.startIndex, fim = ped.deleteContentRange.range.endIndex;
      paras = paras.filter(function (p) {
        const comeco = idx; idx += p.texto.length + 1;
        return !(comeco >= ini && idx <= fim);
      });
    } else if (ped.updateParagraphStyle) {
      let idx = 1; const ini = ped.updateParagraphStyle.range.startIndex, fim = ped.updateParagraphStyle.range.endIndex;
      paras.forEach(function (p) {
        const comeco = idx; idx += p.texto.length + 1;
        if (comeco >= ini && comeco <= fim) p.estilo = ped.updateParagraphStyle.paragraphStyle.namedStyleType;
      });
    }
  });
}
let estado = {};
let sincronizarIndiceRegistroDoc;
const FONTES = { diario: "planilha-ficticia" };
const DOC_REGISTRO_ESCRITO_ID = "documento-ficticio";
function celulaTexto(v) { return String(v == null ? "" : v).trim(); }
async function chamarGoogle(url, opcoes) {
  if (opcoes && opcoes.method === "POST") {
    aplicarPedidos(JSON.parse(opcoes.body).requests);
    return {};
  }
  return montarDoc();
}
async function lerPlanilha() { return { values: planilha }; }
async function gravarLinha(id, faixa, valores) {
  const m = faixa.match(/B(\d+):E\d+/); planilha[Number(m[1]) - 1] = valores;
}
eval(trecho("function textoDoDoc(", "function tituloSolicitacao(") +
  trecho("function paragrafosDocSolicitacoes(", "function pedidosPromoverTitulosSolicitacoes(") +
  trecho("function tituloRegistroEscrito(", "function pedidosPromoverTitulosRegistro(") +
  trecho("async function enviarRegistroEscritoDoc(", "\nasync function enviarNota") +
  trecho("function separarRegistrosSecao(", "function desenharRegistroEscrito()") +
  "\nsincronizarIndiceRegistroDoc = async function () { return montarDoc(); };" +
  "\nglobal.enviarRegistroEscritoDoc=enviarRegistroEscritoDoc;global.enviarEdicaoRegistro=enviarEdicaoRegistro;global.separarRegistrosSecao=separarRegistrosSecao;");
(async function () {
  paras = [
    { texto: "02/01/2027", estilo: "HEADING_2", headingId: "h1" },
    { texto: "primeiro relato fictício", estilo: "NORMAL_TEXT" },
    { texto: "[05:00 - 02/01/2027 - registro pelo app: cod111]", estilo: "NORMAL_TEXT" },
    { texto: "", estilo: "NORMAL_TEXT" }
  ];
  planilha = [["02/01/2027", "05:00", "primeiro relato fictício", "[05:00 - 02/01/2027 - registro pelo app: cod111]"]];
  await enviarRegistroEscritoDoc("02/01/2027",
    "segundo relato fictício\n[06:00 - 02/01/2027 - registro pelo app: cod222]");
  const textos = paras.map(function (p) { return p.texto; });
  ok("3 registro novo abaixo do anterior", textos.indexOf("segundo relato fictício") > textos.indexOf("[05:00 - 02/01/2027 - registro pelo app: cod111]"), textos.join("|"));
  const iMarca1 = textos.indexOf("[05:00 - 02/01/2027 - registro pelo app: cod111]");
  ok("4 linha em branco entre registros", textos[iMarca1 + 1] === "" && textos[iMarca1 + 2] === "segundo relato fictício", textos.join("|"));
  ok("5 registro sem título próprio", paras.filter(function (p) { return p.estilo === "HEADING_2"; }).length === 1 &&
    paras.every(function (p) { return p.texto === "02/01/2027" || p.estilo === "NORMAL_TEXT"; }));
  // Nova tentativa não duplica.
  await enviarRegistroEscritoDoc("02/01/2027",
    "segundo relato fictício\n[06:00 - 02/01/2027 - registro pelo app: cod222]");
  ok("6 nova tentativa não duplica", paras.filter(function (p) { return p.texto === "segundo relato fictício"; }).length === 1);
  // Alterar o primeiro registro: texto muda, marca fica, planilha acompanha.
  await enviarEdicaoRegistro({ codigo: "cod111", titulo: "02/01/2027",
    textoAntigo: "primeiro relato fictício", textoNovo: "primeiro relato corrigido" });
  const textos2 = paras.map(function (p) { return p.texto; });
  ok("7 alteração edita o texto e mantém a marca", textos2.includes("primeiro relato corrigido") &&
    !textos2.includes("primeiro relato fictício") &&
    textos2[textos2.indexOf("primeiro relato corrigido") + 1] === "[05:00 - 02/01/2027 - registro pelo app: cod111]", textos2.join("|"));
  ok("8 alteração sincroniza pra planilha sem duplicar", planilha.length === 1 && planilha[0][2] === "primeiro relato corrigido");
  await enviarEdicaoRegistro({ codigo: "cod111", titulo: "02/01/2027",
    textoAntigo: "primeiro relato fictício", textoNovo: "primeiro relato corrigido" });
  ok("9 repetir alteração não duplica", paras.filter(function (p) { return p.texto === "primeiro relato corrigido"; }).length === 1);
  // Separação em registros para a tela de alterar.
  const regs = separarRegistrosSecao("relato um\n[05:00 - 02/01/2027 - registro pelo app: cod111]\n\nrelato dois\n[06:00 - 02/01/2027 - registro pelo app: cod222]");
  ok("10 tela separa cada registro com seu código", regs.length === 2 && regs[0].codigo === "cod111" && regs[1].texto === "relato dois");
  console.log("\nRESULTADO: " + passou + " passaram, " + falhou + " falharam");
  process.exit(falhou ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
