'use strict';
/* Casos reais tirados dos relatórios da Bia. Cada erro que acontecer no jogo vira um caso aqui, para sempre.
   Quando ela mudar uma regra, o caso que deixa de valer é editado no mesmo commit, com a data e a decisão dela ao lado. */
const path = require('path');
const { carregar } = require('./caixa.js');
const RAIZ = path.join(__dirname, '..');

const principal = (gemas, guardado) => carregar(path.join(RAIZ, 'pokeidle-monitor.user.js'), { tela: { '#tr-gemas': String(gemas), '#tr-gold': '10000000', '#tr-nick': 'biafontenelle' }, guardado: guardado || {} });
const anuncio = (id, nome, nivel, preco, shiny, extra) => Object.assign({ id, moeda: 'orb', preco, pokemonId: 900000 + id, compravelEm: 0, ficha: { id: 900000 + id, nome, level: nivel, shiny: !!shiny, quality: 1.2, potencia: 1, ivTotal: 100, nota: 5 } }, extra || {});
const ultimoRegistro = (T) => { const x = T.relatorio[T.relatorio.length - 1]; return x ? String(x[2]) : ''; };

const casos = [];
const caso = (nome, fn) => casos.push({ nome, fn });
const igual = (veio, esperado, oQue) => { if (veio !== esperado) throw new Error(oQue + ': esperado ' + JSON.stringify(esperado) + ', veio ' + JSON.stringify(veio)); };
const contem = (texto, pedaco, oQue) => { if (String(texto).indexOf(pedaco) < 0) throw new Error(oQue + ': faltou "' + pedaco + '" em "' + String(texto).slice(0, 160) + '"'); };

/* ---------- trava única de gasto (regra 6) ---------- */
caso('30/11 15h05, Mega Lucario shiny a 4.500 com 5.231 Gemas: nenhuma regra fora da trilha de shiny gasta 86% do saldo', () => {
  for (const via of ['regra fixa', 'modelo geral', 'IA', 'base fraca (pessimista)', 'teste (base fraca)', 'item', 'estoque do boss', 'erro em Coins', 'shiny abaixo do piso', 'qualquer nome novo']) {
    const { T } = principal(5231);
    T.agendarLance(anuncio(2343954, 'Mega Lucario', 1663, 4500, true), via, 'caso de teste', '', false, null);
    igual(T.lances.size, 0, 'lance marcado pela via "' + via + '"');
    contem(ultimoRegistro(T), 'recusado (trava única', 'registro da recusa pela via "' + via + '"');
  }
});
caso('trava única: compra de até metade do saldo passa pela trava (2.600 de 5.231)', () => {
  const { T } = principal(5231);
  T.agendarLance(anuncio(11, 'Tyranitar', 1500, 2600, false), 'IA', 'caso de teste', '', true, null);
  igual(T.lances.size, 1, 'lances marcados');
});
caso('trava única: as três exceções decididas por ela seguem valendo (trilha de shiny, vigia manual, Coach)', () => {
  for (const via of ['shiny caro (automático)', 'shiny caro (você aprovou)', 'vigia manual', 'reforço do Coach']) {
    const { T } = principal(5231);
    T.agendarLance(anuncio(12, 'Mega Lucario', 1663, 4500, true), via, 'caso de teste', '', true, null);
    igual(T.lances.size, 1, 'lance pela via "' + via + '"');
  }
});
caso('trava única: nome parecido com exceção não fura (ex.: "vigia manual 2", "reforço do Coach antigo")', () => {
  for (const via of ['vigia manual 2', 'reforço do Coach antigo', 'meu shiny caro']) {
    const { T } = principal(5231);
    T.agendarLance(anuncio(13, 'Garchomp', 1900, 4500, false), via, 'caso de teste', '', true, null);
    igual(T.lances.size, 0, 'lance pela via "' + via + '"');
  }
});
caso('compras pausadas ("lancePausado"): nada é marcado, só registra que compraria', () => {
  const { T } = principal(5231, { lancePausado: true });
  T.agendarLance(anuncio(14, 'Charizard', 600, 30, false), 'reforço do Coach', 'caso de teste', '', true, null);
  igual(T.lances.size, 0, 'lances marcados');
  contem(ultimoRegistro(T), 'COMPRARIA (pausado', 'registro');
});

/* ---------- degraus da trilha de shiny (decisões de 25/11, 26/11, 28/11, 29/11 e 30/11) ----------
   Cada linha é um shiny real da simulação: preço, menor entre a IA e o modelo, pessimista da IA, e a fatia do saldo que o degrau libera (0 = não compra sozinho). */
const SHINY = [
  ['25/11 Mega Abomasnow Nv 2203 a 800', 800, 8000, 6000, 1],
  ['25/11 Numel Nv 2151 a 999', 999, 3212, 3000, 1],
  ['26/11 Mega Gengar Nv 1304 a 3.209', 3209, 22000, 16000, 1],
  ['26/11 Numel Nv 40 a 400', 400, 2159, 1700, 1],
  ['29/11 Pupitar Nv 40 a 3.000', 3000, 8300, 5200, 1],
  ['29/11 Mawile Nv 1051 a 1.000', 1000, 2599, 2500, 1],
  ['29/11 Abomasnow Nv 1491 a 1.200', 1200, 3100, 2300, 1],
  ['29/11 Snover Nv 40 a 1.500', 1500, 4000, 2500, 0.5],
  ['30/11 Vaporeon Nv 2294 a 5.500 (faixa de 40% a 50%, pessimista paga 1,5 vez)', 5500, 12086, 11000, 0.5],
  ['30/11 Yanmega Nv 868 a 1.000 (faixa de 40% a 50%, pessimista sem a taxa não paga 1,5 vez)', 1000, 2278, 1500, 0],
  ['30/11 Gulpin Nv 189 a 1.000', 1000, 2312, 1500, 0],
  ['30/11 Relicanth Nv 1239 a 850', 850, 1864, 1400, 0],
  ['29/11 Larvitar Nv 240 a 1.030 (57% da estimativa)', 1030, 1805, 1400, 0],
  ['29/11 Horsea Nv 267 a 1.200 (53%)', 1200, 2265, 2000, 0],
  ['26/11 Yanmega Nv 1144 a 4.300 (78%)', 4300, 5500, 3500, 0],
  ['30/11 Mega Lucario Nv 1663 a 4.500 (modelo 3.773: mais caro que a estimativa)', 4500, 3773, 8500, 0],
  ['30/11 16h07 Larvitar Nv 20 a 500 (29% de 1.706: acima do corte de 1.500, segue a regra normal)', 500, 1706, 1500, 1],
  ['26/11 Larvitar Nv 1576 a 950 (estimativa 1.300, 73%)', 950, 1300, 850, 0],
];
for (const [nome, preco, ref, pes, esperado] of SHINY) {
  caso('degrau de shiny: ' + nome, () => {
    const { T } = principal(5231);
    igual(T.simDegrau(preco / ref, T.liquido(pes), preco, ref), esperado, 'fatia do saldo');
  });
}
caso('degrau de shiny: até 25% da estimativa sem o pessimista pagar 1,5 vez usa 70% do saldo; até 40%, usa 50%', () => {
  const { T } = principal(5231);
  igual(T.simDegrau(0.25, 1400, 1000), 0.7, 'até 25%');
  igual(T.simDegrau(0.40, 1400, 1000), 0.5, 'até 40%');
  igual(T.simDegrau(0.45, 1400, 1000), 0, 'de 40% a 50% sem a trava do pessimista');
  igual(T.simDegrau(0.52, 9000, 1000), 0, 'acima de 50%');
});

caso('shiny barato (30/11 16h16, decisão dela): com estimativa abaixo de 1.500 só compra sozinho até 25% dela', () => {
  const { T } = principal(5231);
  igual(T.simDegrau(100 / 800, T.liquido(600), 100, 800), 1, 'o exemplo dela: 100 para revender a 800');
  igual(T.simDegrau(300 / 1400, T.liquido(500), 300, 1400), 0.7, '21% de 1.400 com pessimista fraco');
  igual(T.simDegrau(400 / 1400, T.liquido(1300), 400, 1400), 0, '29% de 1.400: antes comprava, agora não');
  igual(T.simDegrau(600 / 1400, T.liquido(1300), 600, 1400), 0, '43% de 1.400');
  igual(T.simDegrau(430 / 1500, T.liquido(1300), 430, 1500), 1, '29% de 1.500: no corte, vale a regra normal');
});

/* ---------- taxa do Mercado e lucro mínimo ---------- */
caso('taxa do Mercado: a conta exata do jogo (12 vira 10, 55 vira 47, 875 vira 772, 4.500 vira 4.035)', () => {
  const { T } = principal(5231);
  igual(T.liquido(12), 10, '12'); igual(T.liquido(55), 47, '55'); igual(T.liquido(875), 772, '875'); igual(T.liquido(4500), 4035, '4.500');
});
caso('lucro mínimo (30/11 13h36, 0,65% do patrimônio): com 4.723 de patrimônio é 31; nunca abaixo de 20 nem de 30% do custo', () => {
  const { T } = principal(4723);
  igual(T.lucroMinimo(50), 31, 'custo 50'); igual(T.lucroMinimo(200), 60, 'custo 200');
  const pobre = principal(731).T;
  igual(pobre.lucroMinimo(10), 20, 'patrimônio de 731, custo 10');
});
caso('lucro mínimo: o ajuste dela pelo Telegram ("lucro minimo 0,5") muda a fatia; valor absurdo é ignorado', () => {
  igual(principal(4723, { lucroMinPat: 0.005 }).T.lucroMinimo(50), 24, 'fatia de 0,5%');
  igual(principal(4723, { lucroMinPat: 0.9 }).T.lucroMinimo(50), 31, 'fatia de 90% (ignorada)');
});

/* ---------- contas extras ---------- */
const extra = (orbs) => {
  let dentro = null;
  const c = carregar(path.join(RAIZ, 'pokeidle-extra.user.js'), { antes: (janela) => { janela.__pokeidleExtraTeste = (x) => { dentro = x; }; } });
  if (!dentro) throw new Error('o script das extras não entregou o gancho de teste');
  dentro.S.nick = 'CapivaraZen'; dentro.S.orbs = orbs; dentro.S.pronto = true;
  return Object.assign(c, { X: dentro });
};
const sinal = (n, cls, via, preco) => ({ n, k: 'lance', id: 2343954, m: 'orb', cls, via, p: preco, qtd: 1, lib: Date.now() + 5000, q: Date.now(), nome: 'Mega Lucario shiny Nv 1663' });
caso('extras: shiny por regra que não é a trilha de shiny não usa mais que metade das Gemas (4.500 com 5.000)', () => {
  const { X } = extra(5000);
  X.receberSinal(sinal(1, 'shiny', 'shiny abaixo do piso', 4500));
  contem(X.M.sinais[X.M.sinais.length - 1][7], 'no máximo metade das Gemas', 'motivo da recusa');
});
caso('extras: o mesmo shiny pela trilha de shiny caro não é barrado por essa trava', () => {
  const { X } = extra(5000);
  X.receberSinal(sinal(2, 'shiny', 'shiny caro (automático)', 4500));
  const motivo = String(X.M.sinais[X.M.sinais.length - 1][7] || '');
  if (motivo.indexOf('no máximo metade das Gemas') >= 0) throw new Error('a trilha de shiny caro foi barrada: ' + motivo);
});
caso('extras: sem Gemas para o anúncio, não entra', () => {
  const { X } = extra(731);
  X.receberSinal(sinal(3, 'shiny', 'shiny caro (automático)', 4500));
  contem(X.M.sinais[X.M.sinais.length - 1][7], 'sem Gemas', 'motivo da recusa');
});

/* Casos que ainda falham de propósito: ficam anotados e não seguram a publicação. Saem daqui para a lista de cima quando a correção for aprovada por ela. */
const pendentes = [
  'Treecko Nv 20 da CapivaraZen (custou 50, anunciado a 99): o bot avalia em 269 o pior da espécie. Espera o estudo da régua de avaliação (estudo 19).',
  'Quase de graça em Coins (até 200 mil): só com revenda prevista de 20 Gemas ou mais. A regra está dentro de um tratador grande e ainda não tem entrada própria para teste.',
  'Conferência completa de um anúncio (conferirCompra) com as respostas do jogo simuladas: hoje os testes cobrem a função central de lance e os degraus, não o caminho inteiro.',
];

module.exports = { casos, pendentes };
