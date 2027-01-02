// v.197: Turmas — tarefas dos discentes por turma, sincronizadas
// com documento próprio no Google Docs (pasta AULAS). Dados
// fictícios isolados: funções puras de gerar/analisar/mesclar o
// documento, sem tocar dados reais nem o Google de verdade.
const fs = require('fs');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const css = fs.readFileSync(__dirname + '/../styles.css', 'utf8');
const sw = fs.readFileSync(__dirname + '/../sw.js', 'utf8');
const app = fs.readFileSync(__dirname + '/../app.js', 'utf8');
let passou = 0, falhou = 0;
function ok(nome, cond) {
  if (cond) { passou++; console.log('ok - ' + nome); }
  else { falhou++; console.log('FALHOU - ' + nome); }
}
const inicio = app.indexOf('/* TURMAS-PURAS-INICIO */');
const fim = app.indexOf('/* TURMAS-PURAS-FIM */');
ok('1 funções puras de turmas presentes', inicio >= 0 && fim > inicio);
const codigo = app.slice(inicio, fim) +
  '\n;({ gerarTextoDocTurma, analisarTextoDocTurma, mesclarTurmaComDoc,' +
  ' marcarTurmaSincronizada, prazoBR, prazoISO });';
const F = eval(codigo);
const PREFIXO_DOC_TURMA = 'Tarefas dos discentes — ';
const agora = '2027-01-02T12:00:00.000Z';
// Criar turma fictícia com tarefa com prazo, sem prazo, subtarefa
// e concluída separada.
let turma = { id: 'turma-ficticia-1', serieTurma: '6º ano A',
  observacoes: '', tarefas: [
    { id: 't1', tema: 'Leitura do conto', prazo: '2027-01-10',
      feita: false, criadoEm: agora, atualizadoEm: agora,
      sincronizada: false, historico: ['adiado de 08/01/2027 para 10/01/2027 em 02/01/2027'],
      subtarefas: [
        { id: 's1', texto: 'Ler as páginas 10 a 14', feita: true,
          atualizadoEm: agora, sincronizada: false },
        { id: 's2', texto: 'Responder às perguntas', feita: false,
          atualizadoEm: agora, sincronizada: false }
      ] },
    { id: 't2', tema: 'Pesquisa livre', prazo: '', feita: false,
      criadoEm: agora, atualizadoEm: agora, sincronizada: false,
      historico: [], subtarefas: [] },
    { id: 't3', tema: 'Cópia do quadro', prazo: '2027-01-02',
      feita: true, criadoEm: agora, atualizadoEm: agora,
      sincronizada: false, historico: [], subtarefas: [] }
  ] };
const texto = F.gerarTextoDocTurma(turma, 'Escola Fictícia', agora);
ok('2 documento identificado por série/turma e escola no topo',
  texto.startsWith('Tarefas dos discentes — 6º ano A\nEscola: Escola Fictícia'));
ok('3 tarefa com prazo e subtarefas com tique próprio no documento',
  texto.includes('☐ Leitura do conto | prazo: 10/01/2027') &&
  texto.includes('  ☑ Ler as páginas 10 a 14') &&
  texto.includes('  ☐ Responder às perguntas'));
ok('4 prazo em branco permitido', texto.includes('☐ Pesquisa livre | prazo: em branco'));
ok('5 concluída separada das pendentes',
  texto.indexOf('Pendentes') < texto.indexOf('☐ Leitura do conto') &&
  texto.indexOf('Concluídas') < texto.indexOf('☑ Cópia do quadro') &&
  texto.indexOf('☑ Cópia do quadro') > texto.indexOf('Concluídas'));
ok('6 histórico de adiamento guardado',
  texto.includes('Histórico: adiado de 08/01/2027 para 10/01/2027'));
const analisado = F.analisarTextoDocTurma(texto);
ok('7 analisar o documento devolve as 3 tarefas e 2 subtarefas',
  analisado.tarefas.length === 3 &&
  analisado.tarefas[0].subtarefas.length === 2 &&
  analisado.tarefas[1].prazo === '' &&
  analisado.tarefas[2].feita === true &&
  analisado.escola === 'Escola Fictícia');
// Sincronizou: marca base; depois edição manual no documento
// (adiar trocando a data, concluir com ☑, tarefa nova sem código,
// observação livre) aparece no app sem duplicar.
F.marcarTurmaSincronizada(turma, 'Escola Fictícia');
const textoEditado = texto
  .replace('prazo: 10/01/2027', 'prazo: 15/01/2027')
  .replace('☐ Pesquisa livre', '☑ Pesquisa livre')
  .replace('Observações\n', 'Observações\nLembrar de avisar a turma.\n')
  .replace('Concluídas\n', '☐ Tarefa nova escrita no documento | prazo: 20/01/2027\n\nConcluídas\n');
const mescla1 = F.mesclarTurmaComDoc(turma,
  F.analisarTextoDocTurma(textoEditado), 'Escola Fictícia', agora,
  '2027-01-02T13:00:00.000Z', '2027-01-02T13:00:00.000Z');
const t1 = mescla1.turma.tarefas.find(t => t.id === 't1');
const t2 = mescla1.turma.tarefas.find(t => t.id === 't2');
ok('8 adiar no documento aparece no app, histórico preservado',
  t1.prazo === '2027-01-15' && t1.historico.length === 1);
ok('9 concluir no documento aparece no app', t2.feita === true);
ok('10 tarefa nova do documento entra sem duplicar as outras',
  mescla1.turma.tarefas.length === 4 &&
  mescla1.turma.tarefas.some(t => t.tema === 'Tarefa nova escrita no documento' && t.prazo === '2027-01-20'));
ok('11 observação livre do documento preservada',
  mescla1.turma.observacoes.includes('Lembrar de avisar a turma.'));
// Apagar no documento não ressuscita; lançamento local novo
// ainda não sincronizado não some.
turma = mescla1.turma;
F.marcarTurmaSincronizada(turma, mescla1.escola);
turma.tarefas.push({ id: 't-local', tema: 'Lançada offline', prazo: '',
  feita: false, criadoEm: agora, atualizadoEm: agora,
  sincronizada: false, historico: [], subtarefas: [] });
const textoSemT3 = F.gerarTextoDocTurma(
  Object.assign({}, turma, { tarefas: turma.tarefas.filter(t => t.id !== 't3' && t.id !== 't-local') }),
  mescla1.escola, agora);
const mescla2 = F.mesclarTurmaComDoc(turma,
  F.analisarTextoDocTurma(textoSemT3), mescla1.escola, agora,
  '2027-01-02T14:00:00.000Z', '2027-01-02T14:00:00.000Z');
ok('12 tarefa apagada no documento não ressuscita',
  !mescla2.turma.tarefas.some(t => t.id === 't3'));
ok('13 lançamento local pendente não se perde na sincronização',
  mescla2.turma.tarefas.some(t => t.id === 't-local'));
// Anotação mais recente vence: mexido dos dois lados, fica a nova.
const turmaConflito = JSON.parse(JSON.stringify(mescla2.turma));
F.marcarTurmaSincronizada(turmaConflito, mescla1.escola);
const localT1 = turmaConflito.tarefas.find(t => t.id === 't1');
localT1.prazo = '2027-01-18';
localT1.atualizadoEm = '2027-01-02T15:00:00.000Z';
const textoConflito = F.gerarTextoDocTurma(turmaConflito, mescla1.escola, agora)
  .replace('prazo: 18/01/2027', 'prazo: 16/01/2027');
const mescla3 = F.mesclarTurmaComDoc(turmaConflito,
  F.analisarTextoDocTurma(textoConflito), mescla1.escola, agora,
  '2027-01-02T14:30:00.000Z', '2027-01-02T15:00:00.000Z');
ok('14 mexido dos dois lados, vale a anotação mais recente',
  mescla3.turma.tarefas.find(t => t.id === 't1').prazo === '2027-01-18');
// Documento fictício sincronizado: gerar de novo é estável.
const textoFinal = F.gerarTextoDocTurma(mescla2.turma, mescla2.escola, agora);
const remescla = F.mesclarTurmaComDoc(mescla2.turma,
  F.analisarTextoDocTurma(textoFinal), mescla2.escola, agora,
  '2027-01-02T14:00:00.000Z', agora);
ok('15 sincronizar de novo não duplica nem muda nada',
  remescla.turma.tarefas.length === mescla2.turma.tarefas.length);
// Tela e integração no app.
ok('16 menu Turmas e tela existem',
  html.includes('data-tela="turmas"') && html.includes('id="tela-turmas"'));
ok('17 nome da escola no topo e criar turma por série/turma',
  html.includes('id="turmas-escola"') && html.includes('id="nova-turma-serie"') &&
  html.indexOf('id="turmas-escola"') < html.indexOf('id="turmas-lista"'));
ok('18 app cria documento na pasta AULAS e sincroniza a fila',
  app.includes('PASTA_AULAS_ID = "1EEHCIPcpUu7FpnXrD2W-H5kOrMByKt2L"') &&
  app.includes('item.tipo === "turma-sync"') &&
  app.includes('sincronizarTurmasDocs'));
ok('19 adiar, subtarefa e concluídas separadas na tela',
  app.includes('Adiar para esta data') && app.includes('Adicionar subtarefa') &&
  app.includes('Atividades concluídas ('));
ok('20 versão 197, cache novo e estilos de turmas',
  html.includes('v.197') && sw.includes('meu-dia-julio-v197') &&
  css.includes('#tela-turmas .turma-tarefa'));
console.log('\nRESULTADO: ' + passou + ' passaram, ' + falhou + ' falharam');
process.exit(falhou ? 1 : 0);
