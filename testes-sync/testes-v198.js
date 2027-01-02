// v.198: Planos de aula por ano dentro do menu Turmas —
// submenus suspensos fechados por padrão, sincronizados com a
// pasta AULAS. Dados fictícios isolados: funções puras de
// classificar/agrupar, sem tocar dados reais nem o Google.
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
const inicio = app.indexOf('/* PLANOS-PURAS-INICIO */');
const fim = app.indexOf('/* PLANOS-PURAS-FIM */');
ok('1 funções puras dos planos presentes', inicio >= 0 && fim > inicio);
const F = eval(app.slice(inicio, fim) +
  '\n;({ ANOS_AULAS, classificarPlanoAula, agruparPlanosAula });');

ok('2 oito submenus, do 5º ano à 3ª série',
  F.ANOS_AULAS.length === 8 &&
  F.ANOS_AULAS[0].rotulo === '5º ano' &&
  F.ANOS_AULAS[7].rotulo === '3ª série do ensino médio');

const c5 = F.classificarPlanoAula('5º ano do ensino fundamental — Gramática');
ok('3 plano do 5º ano cai no submenu certo, com a disciplina',
  c5 && c5.anoChave === '5ano' && c5.disciplina === 'Gramática');
const c3 = F.classificarPlanoAula('3ª série do ensino médio — Literatura');
ok('4 plano da 3ª série cai no submenu certo',
  c3 && c3.anoChave === '3serie' && c3.disciplina === 'Literatura');
const c1 = F.classificarPlanoAula('1ª série do ensino médio — Gramática e Redação');
ok('5 disciplina com “e” preservada',
  c1 && c1.anoChave === '1serie' && c1.disciplina === 'Gramática e Redação');
ok('6 documento de tarefas da turma não entra nos planos',
  F.classificarPlanoAula('Tarefas dos discentes — 5 ANO A') === null);
ok('7 índice não entra como plano de ano',
  F.classificarPlanoAula('ÍNDICE PLANOS DE AULA') === null);
ok('8 nome sem ano não entra em submenu nenhum',
  F.classificarPlanoAula('Concursos Abertos — Recife') === null);

// Pasta fictícia: entra plano novo, sai plano antigo, duplicado
// não duplica, ordem por disciplina dentro do ano.
const pasta1 = [
  { nome: '6º ano do ensino fundamental — Gramática', link: 'L6G' },
  { nome: '6º ano do ensino fundamental — Formação de leitores', link: 'L6F' },
  { nome: '6º ano do ensino fundamental — Gramática', link: 'L6G' },
  { nome: 'Tarefas dos discentes — 6 ANO A', link: 'LT' },
  { nome: '2ª série do ensino médio — Literatura', link: 'L2L' }
];
const g1 = F.agruparPlanosAula(pasta1);
const g6 = g1.find(g => g.chave === '6ano');
ok('9 agrupado por ano, sem duplicar, disciplina em ordem',
  g6.planos.length === 2 &&
  g6.planos[0].disciplina === 'Formação de leitores' &&
  g6.planos[1].disciplina === 'Gramática' &&
  g1.find(g => g.chave === '2serie').planos.length === 1 &&
  g1.find(g => g.chave === '5ano').planos.length === 0);
const pasta2 = pasta1.filter(d => d.link !== 'L6G')
  .concat([{ nome: '6º ano do ensino fundamental — Redação', link: 'L6R' }]);
const g2 = F.agruparPlanosAula(pasta2).find(g => g.chave === '6ano');
ok('10 plano que sai da pasta some e plano novo aparece',
  g2.planos.length === 2 &&
  !g2.planos.some(p => p.link === 'L6G') &&
  g2.planos.some(p => p.disciplina === 'Redação'));

ok('11 submenus dentro da tela Turmas, fechados por padrão',
  html.includes('id="aulas-anos"') &&
  html.indexOf('id="aulas-anos"') > html.indexOf('id="tela-turmas"') &&
  html.indexOf('id="aulas-anos"') < html.indexOf('id="form-nova-turma"') &&
  app.includes('det.setAttribute("data-chave", "aulas-ano-" + grupo.chave)') &&
  !app.slice(app.indexOf('function desenharPlanosAula'),
    app.indexOf('function desenharPlanosAulaGuardados')).includes('.open = true'));
ok('12 sincroniza com a pasta AULAS ao abrir Turmas e ao sincronizar',
  app.includes('if (nome === "turmas" && typeof atualizarPlanosAula === "function") atualizarPlanosAula();') &&
  app.includes('await atualizarPlanosAula();') &&
  app.includes('PASTA_AULAS_ID'));
ok('13 tarefas dos discentes por turma continuam no app',
  app.includes('function desenharTurmas()') &&
  app.includes('sincronizarTurmasDocs') &&
  html.includes('id="turmas-escola"') &&
  html.includes('id="form-nova-turma"'));
ok('14 versão 198 no html, no cache e nos arquivos',
  html.includes('v.198') && html.includes('app.js?v=198') &&
  html.includes('styles.css?v=198') &&
  sw.includes('meu-dia-julio-v198') &&
  css.includes('.aula-ano'));

console.log('\n' + passou + ' passaram, ' + falhou + ' falharam');
process.exit(falhou ? 1 : 0);
