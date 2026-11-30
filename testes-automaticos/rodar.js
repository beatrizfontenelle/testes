'use strict';
/* Roda tudo antes de publicar: node testes-automaticos/rodar.js. Sai com erro se qualquer caso falhar. */
const grupos = [['Estrutura do código', require('./estrutura.js').casos], ['Casos reais', require('./casos.js').casos]];
const { pendentes } = require('./casos.js');
let total = 0, falhas = 0;
for (const [titulo, casos] of grupos) {
  console.log('\n== ' + titulo);
  for (const c of casos) { total++; try { c.fn(); console.log('ok     ' + c.nome); } catch (e) { falhas++; console.log('FALHOU ' + c.nome + '\n       ' + String(e && e.message || e)); } }
}
console.log('\n' + (total - falhas) + ' de ' + total + ' passaram.' + (falhas ? ' NÃO PUBLICAR.' : ' Pode publicar.'));
if (pendentes.length) { console.log('\nPendentes (anotados, não seguram a publicação):'); for (const p of pendentes) console.log('- ' + p); }
process.exit(falhas ? 1 : 0);
