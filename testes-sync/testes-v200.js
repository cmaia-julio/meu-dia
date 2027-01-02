// v.200: Profissionais vira Carreira (concursos, currículo,
// Lattes, certificados e documentos de seleção existentes) e
// Turmas separado em Planos de aula e Tarefas das turmas, os
// dois fechados por padrão. Dados fictícios isolados.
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
const inicio = app.indexOf('/* CARREIRA-PURAS-INICIO */');
const fim = app.indexOf('/* CARREIRA-PURAS-FIM */');
const F = eval(app.slice(inicio, fim) + '\n;({ categorizarCarreira });');

const lista = [
  { id: '1', nome: 'Concursos Abertos — Recife', link: 'L1', origem: 'concursos' },
  { id: '1', nome: 'Concursos Abertos — Recife', link: 'L1', origem: 'carreira' },
  { id: '2', nome: 'Currículo Lattes', link: 'L2', origem: 'busca' },
  { id: '3', nome: 'Perfil do LinkedIn', link: 'L3', origem: 'carreira' },
  { id: '4', nome: 'certificado-curso.pdf', link: 'L4', origem: 'certificados' },
  { id: '5', nome: 'Declaração de experiência', link: 'L5', origem: 'carreira' },
  { id: '6', nome: 'AULAS', link: 'L6', mimeType: 'application/vnd.google-apps.folder' },
  { id: '7', nome: 'Sem link', link: '' }
];
const g = F.categorizarCarreira(lista);
const por = c => g.find(x => x.chave === c).documentos;
ok('1 concursos sem duplicar', por('concursos').length === 1);
ok('2 currículo, Lattes e LinkedIn juntos', por('curriculo').length === 2);
ok('3 certificados na categoria certa', por('certificados').length === 1);
ok('4 documento de seleção restante', por('selecao').length === 1 &&
  por('selecao')[0].nome === 'Declaração de experiência');
ok('5 pasta e documento sem link fora, sem botão quebrado',
  g.reduce((s, x) => s + x.documentos.length, 0) === 5);
ok('6 categoria vazia não desenha botão',
  app.includes('if (!grupo.documentos.length) return;'));

ok('7 menu Carreira no lugar de Profissionais',
  html.includes('data-tela="carreira"') && html.includes('💼 Carreira') &&
  html.includes('id="tela-carreira"') && !html.includes('Profissionais'));
ok('8 Carreira sincroniza pasta, subpastas e Lattes por nome',
  app.includes('PASTA_CARREIRA_ID') && app.includes('PASTA_CONCURSOS_ID') &&
  app.includes('PASTA_CERTIFICADOS_ID') &&
  app.includes("name contains 'Currículo'") &&
  app.includes('await atualizarCarreira();'));
ok('9 categorias de Carreira fechadas por padrão, estado guardado',
  app.includes('"carreira-" + grupo.chave') &&
  app.includes('aplicarDetalhesGuardados(caixa)') &&
  !app.slice(app.indexOf('function desenharCarreira'),
    app.indexOf('function carreiraGuardados')).includes('.open = true'));

const turmas = html.slice(html.indexOf('id="tela-turmas"'),
  html.indexOf('<!-- ORÇAMENTOS -->'));
ok('10 Turmas em duas partes fechadas por padrão',
  turmas.includes('data-chave="turmas-planos-aula"') &&
  turmas.includes('data-chave="turmas-tarefas-turmas"') &&
  turmas.includes('📚 Planos de aula') &&
  turmas.includes('🎓 Tarefas das turmas') &&
  !turmas.includes('<details class="turmas-parte" open'));
ok('11 planos dentro da primeira parte, tarefas na segunda',
  turmas.indexOf('id="aulas-anos"') < turmas.indexOf('turmas-tarefas-turmas') &&
  turmas.indexOf('id="turmas-escola"') > turmas.indexOf('turmas-tarefas-turmas') &&
  turmas.indexOf('id="turmas-lista"') > turmas.indexOf('turmas-tarefas-turmas'));
ok('12 Turmas preservado: escola, nova turma e sincronização',
  turmas.includes('id="form-nova-turma"') &&
  app.includes('function desenharTurmas()') &&
  app.includes('await sincronizarTurmasDocs();') &&
  app.includes('await atualizarPlanosAula();'));
ok('13 visual das partes fechadas e versão 200',
  css.includes('.turmas-parte') && css.includes('.carreira-categoria') &&
  html.includes('v.200') && html.includes('app.js?v=200') &&
  html.includes('styles.css?v=200') && sw.includes('meu-dia-julio-v200'));

console.log('\n' + passou + ' passaram, ' + falhou + ' falharam');
process.exit(falhou ? 1 : 0);
