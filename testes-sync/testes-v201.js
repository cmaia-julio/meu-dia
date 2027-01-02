// v.201: Tarefas das turmas — botões visíveis, excluir com trava
// e Desfazer, selos, ordenação, tipo/disciplina/observação,
// duplicado, apagar concluídas. Dados fictícios isolados, sem
// tocar documento real: só funções puras e leitura do código.
const fs = require('fs');
const app = fs.readFileSync(__dirname + '/../app.js', 'utf8');
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const css = fs.readFileSync(__dirname + '/../styles.css', 'utf8');
const sw = fs.readFileSync(__dirname + '/../sw.js', 'utf8');
let passou = 0, falhou = 0;
function ok(nome, cond) {
  if (cond) { passou++; console.log('ok - ' + nome); }
  else { falhou++; console.log('FALHOU - ' + nome); }
}
const inicio = app.indexOf('/* TURMAS-PURAS-INICIO */');
const fim = app.indexOf('/* TURMAS-PURAS-FIM */');
const PREFIXO_DOC_TURMA = 'Tarefas dos discentes — ';
const F = eval(app.slice(inicio, fim) +
  '\n;({ gerarTextoDocTurma, analisarTextoDocTurma, mesclarTurmaComDoc,' +
  ' marcarTurmaSincronizada, seloPrazoTurma, ordenarPendentesTurma,' +
  ' contagemTurma, tarefaIgualTurma, ultimaDisciplinaTurma,' +
  ' unirRemovidasTurma });');

const HOJE = '2027-01-02', AGORA = '2027-01-02T13:00:00.000Z';
function tarefa(extra) {
  return Object.assign({ id: 't1', tema: 'Leitura do conto', tipo: 'Casa',
    disciplina: 'Português', observacao: 'páginas 10 a 12',
    prazo: '2027-01-05', feita: false, criadoEm: AGORA,
    atualizadoEm: AGORA, sincronizada: true, historico: [],
    subtarefas: [{ id: 's1', texto: 'Responder perguntas', feita: false,
      atualizadoEm: AGORA, sincronizada: true }] }, extra || {});
}
function turmaBase(tarefas, removidas) {
  const t = { id: 'turma1', serieTurma: '6º ano A', observacoes: '',
    tarefas: tarefas, removidas: removidas || [] };
  F.marcarTurmaSincronizada(t, 'Escola X');
  return t;
}

// 1. Linha nova com tipo/disciplina/obs vai e volta do documento.
const t1 = turmaBase([tarefa()]);
const texto1 = F.gerarTextoDocTurma(t1, 'Escola X', AGORA);
ok('1 linha com tipo, disciplina, prazo e obs',
  texto1.includes('☐ Leitura do conto | tipo: Casa | disciplina: Português' +
    ' | prazo: 05/01/2027 | obs: páginas 10 a 12 [tarefa:t1;'));
const lido1 = F.analisarTextoDocTurma(texto1);
ok('2 leitura recupera campos novos e subtarefa',
  lido1.tarefas.length === 1 && lido1.tarefas[0].tipo === 'Casa' &&
  lido1.tarefas[0].disciplina === 'Português' &&
  lido1.tarefas[0].observacao === 'páginas 10 a 12' &&
  lido1.tarefas[0].prazo === '2027-01-05' &&
  lido1.tarefas[0].subtarefas[0].texto === 'Responder perguntas');

// 3. Linha antiga só com prazo continua valendo.
const antigo = [PREFIXO_DOC_TURMA + '6º ano A', 'Escola: Escola X',
  'Série/turma: 6º ano A', '[turma:turma1; escola-atualizado:]',
  '', 'Pendentes',
  '☐ Tema antigo | prazo: 06/01/2027 [tarefa:t9; atualizado:' + AGORA + ']',
  '', 'Concluídas', 'Nenhuma tarefa concluída.', '', 'Observações', ''
].join('\n');
const lidoAntigo = F.analisarTextoDocTurma(antigo);
ok('3 linha antiga sem campos novos é lida',
  lidoAntigo.tarefas.length === 1 &&
  lidoAntigo.tarefas[0].tema === 'Tema antigo' &&
  lidoAntigo.tarefas[0].prazo === '2027-01-06' &&
  lidoAntigo.tarefas[0].tipo === '' && lidoAntigo.tarefas[0].disciplina === '');

// 4. Excluir pendente: trava no documento e não ressuscita na mescla.
const tExcl = turmaBase([], [{ id: 't1', removidoEm: AGORA }]);
const textoExcl = F.gerarTextoDocTurma(tExcl, 'Escola X', AGORA);
ok('4 trava de remoção vai para o documento',
  textoExcl.includes('[removida:t1; em:' + AGORA + ']'));
const docComTarefa = F.analisarTextoDocTurma(texto1);
const mesclaExcl = F.mesclarTurmaComDoc(tExcl, docComTarefa, 'Escola X',
  AGORA, AGORA, AGORA);
ok('5 excluída não volta do documento antigo',
  mesclaExcl.turma.tarefas.length === 0 &&
  mesclaExcl.turma.removidas.some(r => r.id === 't1'));

// 6. Excluir concluída e apagar concluídas: mesmo caminho.
const tConc = turmaBase([tarefa({ id: 't2', feita: true })]);
const textoConc = F.gerarTextoDocTurma(tConc, 'Escola X', AGORA);
const tSemConc = turmaBase([], [{ id: 't2', removidoEm: AGORA }]);
ok('6 concluída apagada não ressuscita',
  F.mesclarTurmaComDoc(tSemConc, F.analisarTextoDocTurma(textoConc),
    'Escola X', AGORA, AGORA, AGORA).turma.tarefas.length === 0);

// 7. Excluir subtarefa: trava vale dentro da tarefa.
const tSemSub = turmaBase([tarefa({ subtarefas: [] })],
  [{ id: 's1', removidoEm: AGORA }]);
const mesclaSub = F.mesclarTurmaComDoc(tSemSub, docComTarefa, 'Escola X',
  AGORA, AGORA, AGORA);
ok('7 subtarefa excluída não volta',
  mesclaSub.turma.tarefas.length === 1 &&
  mesclaSub.turma.tarefas[0].subtarefas.length === 0);

// 8. Desfazer: tarefa restaurada depois da exclusão vence a
// trava que ainda está no documento, e a trava é podada.
const tDesfeita = turmaBase([tarefa({
  atualizadoEm: '2027-01-02T13:05:00.000Z' })], []);
const mesclaDesfeita = F.mesclarTurmaComDoc(tDesfeita,
  F.analisarTextoDocTurma(F.gerarTextoDocTurma(tExcl, 'Escola X', AGORA)),
  'Escola X', AGORA, AGORA, AGORA);
ok('8 Desfazer restaura e poda a trava na sincronização',
  mesclaDesfeita.turma.tarefas.length === 1 &&
  mesclaDesfeita.turma.removidas.length === 0);
const textoDesfeito = F.gerarTextoDocTurma(tDesfeita, 'Escola X', AGORA);
ok('9 documento regravado após Desfazer não tem trava nem perde a tarefa',
  !textoDesfeito.includes('[removida:t1') &&
  F.analisarTextoDocTurma(textoDesfeito).tarefas.length === 1);

// 10. Selos de prazo.
ok('10 selos vencida/hoje/amanhã/sem selo',
  F.seloPrazoTurma('2027-01-01', HOJE, false).chave === 'vencida' &&
  F.seloPrazoTurma(HOJE, HOJE, false).chave === 'hoje' &&
  F.seloPrazoTurma('2027-01-03', HOJE, false).chave === 'amanha' &&
  F.seloPrazoTurma('2027-01-10', HOJE, false) === null &&
  F.seloPrazoTurma('2027-01-01', HOJE, true) === null &&
  F.seloPrazoTurma('', HOJE, false) === null);

// 11. Ordenação: vencidas primeiro, sem prazo no fim, concluída fora.
const ordenadas = F.ordenarPendentesTurma([
  tarefa({ id: 'a', prazo: '' }), tarefa({ id: 'b', prazo: '2027-01-10' }),
  tarefa({ id: 'c', prazo: '2026-12-30' }),
  tarefa({ id: 'd', prazo: '2027-01-02', feita: true }),
  tarefa({ id: 'e', prazo: '2027-01-03' })]);
ok('11 pendentes ordenadas pelo prazo, sem prazo no fim',
  ordenadas.map(t => t.id).join(',') === 'c,e,b,a');

// 12. Contagem do topo da turma.
ok('12 contagem pendentes e vencidas',
  F.contagemTurma([tarefa({ prazo: '2027-01-01' }), tarefa({ id: 'x' }),
    tarefa({ id: 'y', feita: true, prazo: '2026-12-01' })], HOJE).texto ===
    '2 pendentes · 1 vencida');

// 13. Duplicado igual avisa; diferente não.
ok('13 tarefa igual é detectada, diferente não',
  !!F.tarefaIgualTurma([tarefa()], { tema: ' leitura  do conto ',
    prazo: '2027-01-05', tipo: 'Casa', disciplina: 'Português' }) &&
  !F.tarefaIgualTurma([tarefa()], { tema: 'Outra', prazo: '2027-01-05',
    tipo: 'Casa', disciplina: 'Português' }));

// 14. Última disciplina pré-preenche.
ok('14 última disciplina da turma',
  F.ultimaDisciplinaTurma([
    tarefa({ disciplina: 'Gramática', atualizadoEm: '2027-01-01T10:00:00Z' }),
    tarefa({ id: 'z', disciplina: 'Literatura', atualizadoEm: AGORA })
  ]) === 'Literatura');

// 15. Sync dois sentidos com campos novos editados no documento.
const tLocal = turmaBase([tarefa()]);
const textoEditado = texto1.replace('tipo: Casa', 'tipo: Prova')
  .replace('páginas 10 a 12', 'capítulo 3');
const mesclaDoc = F.mesclarTurmaComDoc(tLocal,
  F.analisarTextoDocTurma(textoEditado), 'Escola X', AGORA,
  '2027-01-02T14:00:00.000Z', AGORA);
ok('15 edição no documento chega ao app sem duplicar',
  mesclaDoc.turma.tarefas.length === 1 &&
  mesclaDoc.turma.tarefas[0].tipo === 'Prova' &&
  mesclaDoc.turma.tarefas[0].observacao === 'capítulo 3');

// 16. Tela: botões visíveis, sem bloco antigo, lançar fechado.
const desenho = app.slice(app.indexOf('function desenharTurmas()'),
  app.indexOf('(document.getElementById("form-turmas-escola")'));
ok('16 Adiar, Alterar e Excluir visíveis, bloco antigo fora',
  desenho.includes('btnAdiar.textContent = "Adiar"') &&
  desenho.includes('btnAlterar.textContent = "Alterar"') &&
  desenho.includes('btnExcluir.textContent = "Excluir"') &&
  !desenho.includes('Adiar, alterar ou excluir'));
ok('17 + Nova tarefa fechada, tipo em botões, duplicado confirma',
  desenho.includes('resumoNova.textContent = "+ Nova tarefa"') &&
  app.includes('TIPOS_TAREFA_TURMA') &&
  desenho.includes('Já existe uma tarefa igual nesta turma') &&
  desenho.includes('ultimaDisciplinaTurma(turma.tarefas)'));
ok('18 Desfazer, ✕ da subtarefa e apagar concluídas na tela',
  desenho.includes('btnDesfazer.textContent = "Desfazer"') &&
  desenho.includes('btnExcluirSub.textContent = "✕"') &&
  desenho.includes('"Apagar concluídas desta turma ("') &&
  desenho.includes('travarRemocaoTurma(turma, tarefa.id)'));
const turmasHtml = html.slice(html.indexOf('id="tela-turmas"'),
  html.indexOf('<!-- ORÇAMENTOS -->'));
ok('19 escola e nova turma fechadas por padrão',
  turmasHtml.includes('data-chave="turmas-escola-config"') &&
  turmasHtml.includes('data-chave="turmas-nova-turma-config"') &&
  !turmasHtml.includes('turmas-config" open'));
ok('20 versão 201 e visual novo',
  html.includes('v.201') && html.includes('app.js?v=201') &&
  html.includes('styles.css?v=201') && sw.includes('meu-dia-julio-v201') &&
  css.includes('.turma-botoes') && css.includes('.selo-vencida') &&
  css.includes('.turma-desfazer'));

console.log('\n' + passou + ' passaram, ' + falhou + ' falharam');
process.exit(falhou ? 1 : 0);
