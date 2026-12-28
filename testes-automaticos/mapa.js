'use strict';
/* Gera o MAPA-DO-CODIGO.md: onde mora cada decisão e o que há em cada seção dos quatro scripts, com a linha.
   Uso: node testes-automaticos/mapa.js (grava o arquivo). O teste de estrutura falha se o mapa estiver velho. */
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..');
const SCRIPTS = ['pokeidle-monitor.user.js', 'pokeidle-lives.user.js', 'pokeidle-extra.user.js', 'pokeidle-extra-ponte.user.js', 'pokeidle-vigia.user.js'];
const decisoes = JSON.parse(fs.readFileSync(path.join(__dirname, 'decisoes.json'), 'utf8'));
const SECAO = /^ {0,4}(?:\/\/|\/\*) ?(?:-{5,}|={5,}) ?(.*)$/, FUNCAO = /^ {0,4}(?:async )?function ([A-Za-z0-9_$]+)\(/, SETA = /^ {0,2}(?:const|let) ([A-Za-z0-9_$]+) = (?:async )?(?:\([^)]*\)|[A-Za-z0-9_$]+) =>/;
const limpar = (t) => String(t).replace(/\*\/\s*$/, '').replace(/[-=]{5,}/g, '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();

function lerScript(arq) {
  const linhas = fs.readFileSync(path.join(RAIZ, arq), 'utf8').split('\n'), secoes = [{ de: 1, titulo: 'cabeçalho e começo do script', funcoes: [] }], onde = {};
  linhas.forEach((l, i) => {
    const s = l.match(SECAO);
    if (s && limpar(s[1])) { secoes.push({ de: i + 1, titulo: limpar(s[1]).slice(0, 150), funcoes: [] }); return; }
    const f = l.match(FUNCAO) || l.match(SETA);
    if (f) { secoes[secoes.length - 1].funcoes.push(f[1]); (onde[f[1]] = onde[f[1]] || []).push(i + 1); }
  });
  secoes.forEach((s, i) => { s.ate = i + 1 < secoes.length ? secoes[i + 1].de - 1 : linhas.length; });
  const versao = (linhas.find((l) => /^\/\/ @version/.test(l)) || '').replace(/^\/\/ @version\s+/, '').trim();
  return { arq, total: linhas.length, versao, secoes, onde };
}

function gerar() {
  const S = SCRIPTS.map(lerScript), L = [];
  L.push('# Mapa do código (gerado por `node testes-automaticos/mapa.js`; não editar à mão)', '',
    'Para que serve: achar em segundos onde mora cada mecânica antes de mexer. Primeiro a tabela das decisões (uma decisão, uma função), depois cada script seção por seção, com as linhas e as funções declaradas.',
    'As seções do monitor ainda estão na ordem em que foram escritas (por versão), não por mecânica. A reorganização por mecânica é feita aos poucos, uma mecânica por commit, e este mapa acompanha sozinho.', '',
    '## Onde mora cada decisão', '', '| Script | Decisão | Função (linha) |', '|---|---|---|');
  for (const s of S) for (const [decisao, fs2] of Object.entries(decisoes[s.arq] || {})) L.push('| ' + s.arq.replace('pokeidle-', '').replace('.user.js', '') + ' | ' + decisao + ' | ' + fs2.map((f) => '`' + f + '` (' + ((s.onde[f] || []).join(' e ') || 'NÃO ACHEI') + ')').join(', ') + ' |');
  for (const s of S) {
    L.push('', '## ' + s.arq + ' (versão ' + s.versao + ', ' + s.total + ' linhas, ' + s.secoes.length + ' seções)', '', '| Linhas | Seção | Funções declaradas |', '|---|---|---|');
    for (const x of s.secoes) L.push('| ' + x.de + ' a ' + x.ate + ' | ' + x.titulo + ' | ' + x.funcoes.join(', ') + ' |');
  }
  return L.join('\n') + '\n';
}
function faltas() {
  const out = [];
  for (const arq of SCRIPTS) { const s = lerScript(arq); for (const [decisao, fs2] of Object.entries(decisoes[arq] || {})) for (const f of fs2) { const n = (s.onde[f] || []).length; if (n !== 1) out.push(arq + ': a função "' + f + '" da decisão "' + decisao + '" aparece ' + n + ' vez(es)'); } }
  return out;
}
module.exports = { gerar, faltas, ARQUIVO: path.join(RAIZ, 'MAPA-DO-CODIGO.md') };
if (require.main === module) { fs.writeFileSync(module.exports.ARQUIVO, gerar()); console.log('MAPA-DO-CODIGO.md gravado.'); }
