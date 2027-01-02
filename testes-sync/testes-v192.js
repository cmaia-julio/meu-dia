"use strict";
/* Teste isolado fictício v.192: assinatura [hora - data -
   registro pelo app: código] pequena e discreta no documento
   Diário de sintomas (8 pt cinza) e no app (.marca-registro-app
   12 px cinza), inclusive nas já existentes; registro novo,
   alteração e edição mantêm a assinatura assim, sem duplicar.
   Sem dados reais. */
const fs = require("fs"), path = require("path");
const base = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(base, "index.html"), "utf8");
const codigo = fs.readFileSync(path.join(base, "app.js"), "utf8");
const css = fs.readFileSync(path.join(base, "styles.css"), "utf8");
const sw = fs.readFileSync(path.join(base, "sw.js"), "utf8");
let passou = 0, falhou = 0;
function ok(n, c, d) { if (c) { passou++; console.log(" PASSOU", n); } else { falhou++; console.log(" FALHOU", n, d || ""); } }
ok("1 versão 192 coerente cache", html.includes("v.192</span>") && sw.includes("meu-dia-julio-v192") &&
  html.includes("app.js?v=192") && html.includes("styles.css?v=192"));
ok("2 assinatura pequena e discreta no app", /\.marca-registro-app\{[^}]*font-size:12px[^}]*color:#6b7280/.test(css) &&
  codigo.includes('marca.className = "marca-registro-app"'));
function trecho(ini, fim) { return codigo.slice(codigo.indexOf(ini), codigo.indexOf(fim, codigo.indexOf(ini))); }
let paras, planilha;
function montarDoc() {
  let idx = 1;
  return { revisionId: "rev-ficticia", body: { content: paras.map(function (p) {
    const inicio = idx; idx += p.texto.length + 1;
    return { startIndex: inicio, endIndex: idx, paragraph: {
      paragraphStyle: { namedStyleType: p.estilo, headingId: p.headingId || "" },
      elements: [{ startIndex: inicio, endIndex: idx,
        textRun: { content: p.texto + "\n", textStyle: p.estiloTexto || {} } }] } };
  }) } };
}
function aplicarPedidos(pedidos) {
  pedidos.forEach(function (ped) {
    if (ped.insertText) {
      let pos = ped.insertText.endOfSegmentLocation ? null : ped.insertText.location.index;
      const lista = ped.insertText.text.split("\n").slice(0, -1)
        .map(function (t) { return { texto: t, estilo: "NORMAL_TEXT" }; });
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
    } else if (ped.updateTextStyle) {
      let idx = 1; const ini = ped.updateTextStyle.range.startIndex, fim = ped.updateTextStyle.range.endIndex;
      paras.forEach(function (p) {
        const comeco = idx; idx += p.texto.length + 1;
        if (comeco >= ini && comeco < fim) {
          p.estiloTexto = Object.assign({}, p.estiloTexto, ped.updateTextStyle.textStyle);
        }
      });
    }
  });
}
let estado = {};
const FONTES = { diario: "planilha-ficticia" };
const DOC_REGISTRO_ESCRITO_ID = "documento-ficticio";
function celulaTexto(v) { return String(v == null ? "" : v).trim(); }
function dataBR(v) { return v; }
function horaAgora() { return "07:00"; }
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
eval(trecho("function codigoRegistroApp(", "function estadoInicial()") +
  trecho("function textoDoDoc(", "function tituloSolicitacao(") +
  trecho("function paragrafosDocSolicitacoes(", "function pedidosPromoverTitulosSolicitacoes(") +
  trecho("function estiloLinkIndiceSolicitacao(", "function pedidosIndiceSolicitacoesDoc(") +
  trecho("function tituloRegistroEscrito(", "\nasync function enviarNota") +
  trecho("function separarRegistrosSecao(", "function desenharRegistroEscrito()") +
  "\nglobal.enviarRegistroEscritoDoc=enviarRegistroEscritoDoc;" +
  "global.enviarEdicaoRegistro=enviarEdicaoRegistro;" +
  "global.enviarAlteracaoRegistro=enviarAlteracaoRegistro;" +
  "global.pedidosEstiloMarcasRegistro=pedidosEstiloMarcasRegistro;" +
  "global.sincronizarIndiceRegistroDoc=sincronizarIndiceRegistroDoc;");
function marcaDiscreta(p) {
  const e = p.estiloTexto || {}, cor = (((e.foregroundColor || {}).color || {}).rgbColor) || {};
  return e.fontSize && e.fontSize.magnitude === 8 &&
    Math.abs((cor.red || 0) - 0.42) < 0.03 &&
    Math.abs((cor.green || 0) - 0.45) < 0.03 &&
    Math.abs((cor.blue || 0) - 0.50) < 0.03;
}
(async function () {
  paras = [
    { texto: "Índice rápido", estilo: "NORMAL_TEXT" },
    { texto: "• 02/01/2027", estilo: "NORMAL_TEXT" },
    { texto: "", estilo: "NORMAL_TEXT" },
    { texto: "02/01/2027", estilo: "HEADING_2", headingId: "h1" },
    { texto: "primeiro relato fictício", estilo: "NORMAL_TEXT" },
    { texto: "[05:00 - 02/01/2027 - registro pelo app: cod111]", estilo: "NORMAL_TEXT",
      estiloTexto: { fontSize: { magnitude: 10, unit: "PT" } } },
    { texto: "", estilo: "NORMAL_TEXT" }
  ];
  planilha = [["02/01/2027", "05:00", "primeiro relato fictício", "[05:00 - 02/01/2027 - registro pelo app: cod111]"]];
  // Assinatura já existente fica pequena na sincronização.
  await sincronizarIndiceRegistroDoc();
  let marcas = paras.filter(function (p) { return p.texto.includes("registro pelo app:"); });
  ok("3 assinatura existente fica 8 pt cinza", marcas.length === 1 && marcaDiscreta(marcas[0]));
  ok("4 relato não é reescrito nem encolhido", paras.some(function (p) {
    return p.texto === "primeiro relato fictício" && !p.estiloTexto;
  }));
  // Registro novo entra com assinatura pequena; repetir não duplica.
  await enviarRegistroEscritoDoc("02/01/2027",
    "segundo relato fictício\n[06:00 - 02/01/2027 - registro pelo app: cod222]");
  await enviarRegistroEscritoDoc("02/01/2027",
    "segundo relato fictício\n[06:00 - 02/01/2027 - registro pelo app: cod222]");
  marcas = paras.filter(function (p) { return p.texto.includes("registro pelo app:"); });
  ok("5 registro novo com assinatura pequena, sem duplicar",
    paras.filter(function (p) { return p.texto === "segundo relato fictício"; }).length === 1 &&
    marcas.length === 2 && marcas.every(marcaDiscreta));
  // Alteração pelo app também leva assinatura pequena.
  await enviarAlteracaoRegistro({ titulo: "02/01/2027", data: "02/01/2027",
    hora: "07:00", texto: "alteração fictícia", codigo: "cod333" });
  marcas = paras.filter(function (p) { return p.texto.includes("registro pelo app:"); });
  ok("6 alteração com assinatura pequena", marcas.length === 3 && marcas.every(marcaDiscreta));
  // Editar o relato mantém a assinatura pequena e sincroniza a planilha.
  await enviarEdicaoRegistro({ codigo: "cod111", titulo: "02/01/2027",
    textoAntigo: "primeiro relato fictício", textoNovo: "primeiro relato corrigido" });
  marcas = paras.filter(function (p) { return p.texto.includes("registro pelo app:"); });
  ok("7 edição mantém assinatura pequena e planilha acompanha",
    paras.some(function (p) { return p.texto === "primeiro relato corrigido"; }) &&
    marcas.every(marcaDiscreta) && planilha.length === 1 &&
    planilha[0][2] === "primeiro relato corrigido");
  // Sincronizar de novo não pede estilo outra vez nem duplica.
  const pedidos = pedidosEstiloMarcasRegistro(montarDoc());
  ok("8 já discreta não gera novo pedido", pedidos.length === 0);
  console.log("\nRESULTADO: " + passou + " passaram, " + falhou + " falharam");
  process.exit(falhou ? 1 : 0);
})().catch(function (e) { console.error(e); process.exit(1); });
