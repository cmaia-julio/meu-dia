// v.193: menus Documentos e emergência + Concursos (dados fictícios:
// só conferência do HTML/CSS publicado, sem tocar dados reais).
const fs=require('fs');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const css=fs.readFileSync(__dirname+'/../styles.css','utf8');
const sw=fs.readFileSync(__dirname+'/../sw.js','utf8');
let passou=0,falhou=0;
function ok(nome,cond){ if(cond){passou++;console.log('ok - '+nome);} else {falhou++;console.log('FALHOU - '+nome);} }
ok('1 botão Documentos e emergência no menu', html.includes('data-tela="documentos"')&&html.includes('Documentos e emergência'));
ok('2 botão Concursos no menu', html.includes('data-tela="concursos"'));
ok('3 tela documentos existe', html.includes('id="tela-documentos"'));
ok('4 tela concursos existe', html.includes('id="tela-concursos"'));
const doc=html.split('id="tela-documentos"')[1].split('id="tela-concursos"')[0];
ok('5 quatro botões grandes de documento', (doc.match(/doc-botao/g)||[]).length===4);
ok('6 emergência/diário/controle/solicitações presentes', ['Emergência','Diário de sintomas','Controle de medicação','Minhas solicitações'].every(t=>doc.includes(t)));
ok('7 comprovantes fechado e não localizado, sem link inventado', doc.includes('data-chave="documentos-comprovantes"')&&doc.includes('ainda não localizado')&&!doc.includes('Comprovante de residência</a>'));
const con=html.split('id="tela-concursos"')[1].split('<!-- ORÇAMENTOS -->')[0];
ok('8 concursos diz que nada aberto aceita PND 2025', con.includes('Nenhuma seleção aberta encontrada que aceite a PND 2025'));
ok('9 última conferência 31/12/2026', con.includes('31/12/2026'));
ok('10 itens acompanhados com situação', con.includes('Professor I')&&con.includes('700 vagas')&&con.includes('edital ainda não publicado'));
ok('11 app não faz inscrição', con.includes('Nenhuma inscrição é feita por aqui')&&!con.includes('Inscrever-se'));
ok('12 fonte é a planilha de seleções existente', con.includes('1sgofoQvT8lUZCDmK8gd_pSVgU0-dMb6IlaqCFmhVLQ4'));
ok('13 versão 193 e cache novo', html.includes('v.193')&&sw.includes('meu-dia-julio-v193'));
ok('14 botões grandes no CSS', css.includes('.doc-botoes')&&css.includes('min-height:72px'));
console.log('\nRESULTADO: '+passou+' passaram, '+falhou+' falharam');
process.exit(falhou?1:0);
