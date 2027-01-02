// v.199: planos de aula em card-resumo dentro de Turmas —
// disciplina, tema e objetivo vindos do documento, botão para o
// documento completo. Dados fictícios isolados, sem Google real.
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
const F = eval(app.slice(inicio, fim) +
  '\n;({ agruparPlanosAula, extrairResumoPlano });');

const r = F.extrairResumoPlano([
  '5º ano do ensino fundamental — Gramática',
  'Tema: Pontuação dentro do texto.',
  'Gênero textual: Texto informativo.',
  'Objetivo: Usar ponto final e vírgula separando ideias.',
  'Tema: segundo tema não substitui o primeiro.'
]);
ok('1 tema e objetivo extraídos do documento, sem inventar',
  r.tema === 'Pontuação dentro do texto.' &&
  r.objetivo === 'Usar ponto final e vírgula separando ideias.');
const r2 = F.extrairResumoPlano(['Plano sem tema nem objetivo.']);
ok('2 documento sem tema/objetivo fica em branco, sem inventar',
  r2.tema === '' && r2.objetivo === '');

const pasta = [
  { nome: '5º ano do ensino fundamental — Gramática', link: 'L5G', id: 'a',
    tema: 'Pontuação.', objetivo: 'Separar ideias.' },
  { nome: '5º ano do ensino fundamental — Formação de leitores', link: 'L5F', id: 'b' },
  { nome: '3ª série do ensino médio — Literatura', link: 'L3L', id: 'c',
    tema: 'Poesia moderna.', objetivo: 'Compartilhar sentidos.' }
];
const g = F.agruparPlanosAula(pasta);
const g5 = g.find(x => x.chave === '5ano');
ok('3 card no ano certo carregando disciplina, tema e objetivo',
  g5.planos.length === 2 &&
  g5.planos.find(p => p.disciplina === 'Gramática').tema === 'Pontuação.' &&
  g5.planos.find(p => p.disciplina === 'Gramática').objetivo === 'Separar ideias.' &&
  g.find(x => x.chave === '3serie').planos[0].tema === 'Poesia moderna.');
ok('4 plano sem resumo continua no card, só disciplina e nome',
  g5.planos.find(p => p.disciplina === 'Formação de leitores').tema === '' &&
  app.includes('plano-card-nome'));
const semUm = F.agruparPlanosAula(pasta.filter(p => p.id !== 'a'))
  .find(x => x.chave === '5ano');
ok('5 plano que sai da pasta some do card', semUm.planos.length === 1);

ok('6 desenho do card-resumo com botão do documento completo',
  app.includes('card.className = "plano-card"') &&
  app.includes('"Tema: " + plano.tema') &&
  app.includes('"Objetivo: " + plano.objetivo') &&
  app.includes('"Abrir documento completo"') &&
  css.includes('.plano-card'));
ok('7 tema e objetivo acompanham o documento ao sincronizar',
  app.includes('extrairResumoPlano(paragrafos)') &&
  app.includes('docs.googleapis.com/v1/documents/" + f.id') &&
  app.includes('modifiedTime'));
ok('8 submenus fechados por padrão e Turmas preservado',
  !app.slice(app.indexOf('function desenharPlanosAula'),
    app.indexOf('function desenharPlanosAulaGuardados')).includes('.open = true') &&
  app.includes('function desenharTurmas()') &&
  html.includes('id="turmas-escola"'));
ok('9 lista inicial com tema e objetivo dos 19 planos',
  (app.match(/ini\("/g) || []).length >= 19 &&
  app.includes('Pasárgada') === false &&
  app.includes('Poesia moderna e contemporânea'));
ok('10 versão 199 no html, no cache e nos arquivos',
  html.includes('v.199') && html.includes('app.js?v=199') &&
  html.includes('styles.css?v=199') && sw.includes('meu-dia-julio-v199'));

console.log('\n' + passou + ' passaram, ' + falhou + ' falharam');
process.exit(falhou ? 1 : 0);
