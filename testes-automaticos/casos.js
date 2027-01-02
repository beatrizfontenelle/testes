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
  for (const via of ['regra fixa', 'modelo geral', 'IA', 'base fraca (pessimista)', 'teste (base fraca)', 'item', 'estoque do boss', 'estoque de chave', 'erro em Coins', 'shiny abaixo do piso', 'qualquer nome novo']) {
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
/* ---------- item muito abaixo do preço (5/12 09h38, decisão dela: casa de 14 mil anunciada a 1.400 é para comprar) ---------- */
const diaDe = (dias) => { const d = new Date(Date.now() - dias * 24 * 3600e3); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const PRECOS_CASAS = () => ({ [diaDe(3)]: { 'Rare House': { n: 4, min: 11177, max: 12500, med: 12000 }, 'Bicycle Fragment': { n: 790, min: 118, max: 133, med: 133 } }, [diaDe(2)]: { 'Rare House': { n: 11, min: 10500, max: 11998, med: 11000 }, 'Bicycle Fragment': { n: 1366, min: 2, max: 133, med: 130 } },
  [diaDe(1)]: { 'Rare House': { n: 7, min: 11500, max: 12850, med: 12000 }, 'Mythic House': { n: 1, min: 60000, max: 60000, med: 60000 }, 'Bicycle Fragment': { n: 854, min: 2, max: 242, med: 130 } }, [diaDe(0)]: { 'Rare House': { n: 3, min: 12200, max: 13000, v: [12200, 13000, 12850] } } });
caso('5/12 09h33, só 3 vendas de Rare House na lista guardada (tomada por pedras) com 4 a 11 vendas por dia no jogo: a referência sai do resumo por dia', () => {
  const m = Math.round(Date.now() / 60000), v = (i, nome, g) => [2900000 + i, m - 600, nome, 1, g * 100, 1, 0, 0];
  const c = principal(5179, { precosItens: PRECOS_CASAS(), vendasItens: [v(1, 'Rare House #006030', 12200), v(2, 'Rare House #005801', 12850), v(3, 'Rare House #005943', 13000)] });
  const h = c.T.refItem('Rare House');
  igual(h.ok, true, 'achou a Rare House'); igual(h.vendas, 25, 'vendas na semana pelo resumo por dia'); igual(Math.round(h.ref), 11000, 'referência (a menor mediana dos últimos dias)'); igual(h.forte, true, 'base forte (20+ vendas em 3+ dias)');
  igual(c.T.refItem('Mythic House').ok, false, 'Mythic House, com 1 venda só, segue sem referência');
});
caso('5/12 09h38, decisão dela: uma unidade de item muito abaixo do preço usa mais saldo (Rare House de 11.000 com 5.179 Gemas livres)', () => {
  const { T } = principal(5179);
  const a = T.regraItem(11000, 1400, 'orb', true); igual(!!(a && a.uma && a.erro), true, 'a 1.400 (13% do preço), base forte: compra uma, pelo erro de preço');
  const b = T.regraItem(11000, 2700, 'orb', true); igual(!!(b && b.erro), true, 'a 2.700 (25% do preço), base forte: pode usar o saldo todo');
  igual(T.regraItem(11000, 3000, 'orb', true), null, 'a 3.000 (27% do preço): só metade do saldo (2.589), não compra');
  const d = T.regraItem(11000, 1400, 'orb', false); igual(!!(d && d.uma && !d.erro), true, 'a 1.400 sem base forte: compra uma dentro da metade do saldo');
  igual(T.regraItem(11000, 2700, 'orb', false), null, 'a 2.700 sem base forte: passa da metade do saldo, não compra');
  igual(T.regraItem(11000, 5500, 'orb', true), null, 'a 5.500: custa mais que o saldo');
  igual(T.regraItem(11000, 1400, 'gold', true), null, 'em Coins não vale o degrau');
  const f = T.regraItem(130, 65, 'orb', true); igual(!!(f && !f.uma), true, 'fragmento a 65 (metade de 130): regra de sempre'); igual(Math.round(f.permitido), 1295, 'lote de fragmento segue em 25% do saldo');
});
caso('trava única: item em erro de preço é a quarta exceção (5/12, decisão dela); pela via "item" a mesma compra segue barrada', () => {
  const item = (id) => ({ id, tipo: 'item', itemId: 70500, ficha: { nome: 'Rare House' }, preco: 2700, precoUnit: 2700, qtdCompra: 1, moeda: 'orb', compravelEm: 0 });
  { const { T } = principal(5179); T.agendarLance(item(21), 'item em erro de preço', 'caso de teste', '', false, null); igual(T.lances.size, 1, 'lance pela via do erro de preço'); }
  { const { T } = principal(5179); T.agendarLance(item(22), 'item', 'caso de teste', '', false, null); igual(T.lances.size, 0, 'lance pela via "item"'); contem(ultimoRegistro(T), 'recusado (trava única', 'registro da recusa'); }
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
  ['30/11 Vaporeon Nv 2294 a 5.500 (46%; comprava com o pessimista pagando 1,5 vez; em 6/12 19h54 ela tirou a faixa de 40% a 50%)', 5500, 12086, 11000, 0],
  ['30/11 Yanmega Nv 868 a 1.000 (44%)', 1000, 2278, 1500, 0],
  ['30/11 Gulpin Nv 189 a 1.000', 1000, 2312, 1500, 0],
  ['30/11 Relicanth Nv 1239 a 850', 850, 1864, 1400, 0],
  ['29/11 Larvitar Nv 240 a 1.030 (57% da estimativa)', 1030, 1805, 1400, 0],
  ['29/11 Horsea Nv 267 a 1.200 (53%)', 1200, 2265, 2000, 0],
  ['26/11 Yanmega Nv 1144 a 4.300 (78%)', 4300, 5500, 3500, 0],
  ['30/11 Mega Lucario Nv 1663 a 4.500 (modelo 3.773: mais caro que a estimativa)', 4500, 3773, 8500, 0],
  ['30/11 16h07 Larvitar Nv 20 a 500 (29% de 1.706: acima do corte de 1.500, segue a regra normal)', 500, 1706, 1500, 1],
  ['26/11 Larvitar Nv 1576 a 950 (estimativa 1.300, 73%)', 950, 1300, 850, 0],
];
/* 5/12 19h22 e 19h32, decisão dela (provisória): o freio de compras fica ligado. Os casos abaixo guardam a regra cheia da trilha, que volta quando ela soltar o freio; por isso rodam com ele solto. Os casos do freio estão no fim do arquivo. */
const REGRA_CHEIA = { freioCompras: false };
for (const [nome, preco, ref, pes, esperado] of SHINY) {
  caso('degrau de shiny: ' + nome, () => {
    const { T } = principal(5231, REGRA_CHEIA);
    igual(T.simDegrau(preco / ref, T.liquido(pes), preco, ref), esperado, 'fatia do saldo');
  });
}
caso('degrau de shiny: até 25% da estimativa sem o pessimista pagar 1,5 vez usa 70% do saldo; até 40%, usa 50%', () => {
  const { T } = principal(5231, REGRA_CHEIA);
  igual(T.simDegrau(0.25, 1400, 1000), 0.7, 'até 25%');
  igual(T.simDegrau(0.40, 1400, 1000), 0.5, 'até 40%');
  igual(T.simDegrau(0.4005, 1400, 1000), 0.5, '40,05% conta como 40% (Larvitar shiny a 1.000 de 27/11)');
  igual(T.simDegrau(0.45, 1400, 1000), 0, 'de 40% a 50%: não compra');
  igual(T.simDegrau(0.45, 9000, 1000), 0, 'de 40% a 50% nem com o pessimista pagando 1,5 vez (decisão dela em 6/12 19h54)');
  igual(T.simDegrau(0.52, 9000, 1000), 0, 'acima de 50%');
});

caso('shiny barato (30/11 16h16, decisão dela): com estimativa abaixo de 1.500 só compra sozinho até 25% dela', () => {
  const { T } = principal(5231, REGRA_CHEIA);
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
caso('lucro mínimo (30/11 19h56, decisão dela depois do estudo 19; antes era também 0,65% do patrimônio): o maior entre 30 Gemas e 30% do custo, igual para qualquer patrimônio', () => {
  for (const gemas of [731, 4723, 15000]) { const { T } = principal(gemas);
    igual(T.lucroMinimo(10), 30, 'custo 10 com ' + gemas); igual(T.lucroMinimo(50), 30, 'custo 50 com ' + gemas); igual(T.lucroMinimo(200), 60, 'custo 200 com ' + gemas); igual(T.lucroMinimo(1200), 360, 'custo 1.200 com ' + gemas); }
  igual(principal(4723, { lucroMinPat: 0.02 }).T.lucroMinimo(50), 30, 'ajuste antigo guardado no Tampermonkey não vale mais');
});

/* ---------- contas extras ---------- */
const extra = (orbs) => {
  let dentro = null; const avisos = [];
  const c = carregar(path.join(RAIZ, 'pokeidle-extra.user.js'), { antes: (janela) => { janela.__pokeidleExtraTeste = (x) => { dentro = x; }; janela.postMessage = (d) => { if (d && d.pokeidleExtraAviso) avisos.push(d.pokeidleExtraAviso); }; } });
  if (!dentro) throw new Error('o script das extras não entregou o gancho de teste');
  dentro.S.nick = 'CapivaraZen'; dentro.S.orbs = orbs; dentro.S.pronto = true;
  return Object.assign(c, { X: dentro, avisos });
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

/* ---------- trilha do inicial no relatório das extras (14/12, pedido dela: "Quero também o Ao2 das extras no relatório") ---------- */
caso('14/12, trilha do inicial nas extras: o relatório diz os abates do inicial, se ele é o ativo e quanto falta para o Ao2 (150 mil) e a TM (300 mil)', () => {
  const { X } = extra(5000);
  igual(X.inicialTxt(), 'ainda não li', 'sem a lista de pokemon');
  X.S.pk = new Map([[7, { id: 7, nome: 'Venusaur', level: 1643, starter: true, abatesInicial: 128500 }], [8, { id: 8, nome: 'Scizor', level: 900 }]]); X.S.activeId = 7;
  const t = Date.now(); X.abates.length = 0; for (let i = 0; i < 1000; i++) X.abates.push(t - 3600e3 + 1000 + i * 3590);
  const txt = X.inicialTxt();
  contem(txt, 'Venusaur Nv 1643 | é o ativo: sim | abates com o inicial: 128.500', 'contador'); contem(txt, 'Ao2 (150.000): faltam 21.500, ~0,9 dias', 'Ao2'); contem(txt, 'TM (300.000): faltam 171.500, ~7,1 dias', 'TM');
  contem(X.relatorio(), 'trilha do inicial: Venusaur Nv 1643', 'linha no relatório');
  X.S.activeId = 8; contem(X.inicialTxt(), 'é o ativo: NÃO', 'inicial fora da frente'); if (X.inicialTxt().indexOf('dias') >= 0) throw new Error('não pode prever dias com o inicial parado');
  X.S.pk.get(7).abatesInicial = 150200; X.S.activeId = 7; contem(X.inicialTxt(), 'Ao2 (150.000): já tem', 'marco alcançado');
});

/* ---------- farm e Pokedex no relatório das extras (14/12 15h38, pedido dela: "é para ter quantos shines foram vistos, abates por hora, tudo isso") ---------- */
caso('14/12, farm das extras: abate é a morte do selvagem (o jogo não manda evento "abate"), a bola conta arremesso, captura e shiny visto, e a Pokedex soma os shiny vistos da conta', () => {
  const { X } = extra(5000);
  X.M.farm.desde = Date.now() - 2 * 3600e3; X.M.farm.hunt = 'larvitar';
  const morte = { k: 'morte', quem: 'selvagem', nome: 'Larvitar', xpTreinador: 50000, xpPokemon: 50000, ouro: 1000, drops: [{ nome: 'Rock Stone', qtd: 1 }] };
  X.receber(JSON.stringify({ t: 'batalha', ev: [morte, morte, { k: 'bola', ballId: 4, sucesso: false, chance: 0.015, shiny: false }, { k: 'bola', ballId: 4, sucesso: true, chance: 0.015, shiny: false }] }));
  X.receber(JSON.stringify({ t: 'batalha', ev: [{ k: 'bola', ballId: 4, sucesso: false, chance: 0.015, shiny: true }] }));
  igual(X.M.farm.abates, 2, 'abates'); igual(X.abates.length, 2, 'o ritmo da trilha do inicial usa a mesma contagem'); igual(X.M.farm.bolas, 3, 'arremessos'); igual(X.M.farm.capturas, 1, 'capturas'); igual(X.M.farm.vistos, 1, 'shiny visto que escapou'); igual(X.M.farm.shinies, 0, 'shiny capturado');
  const txt = X.farmTxt();
  contem(txt, '2 abates (1/h)', 'abates por hora'); contem(txt, '3 arremessos, 1 capturas, 1 shiny visto(s) e não capturado(s), 0 shiny capturado(s)', 'bolas'); contem(txt, 'drops: Rock Stone ×2', 'drops');
  igual(X.dexTxt(), 'ainda não li', 'sem Pokedex');
  X.S.dex = { 246: { k: 70306, c: 1190, sv: 2 }, 247: { k: 205381, c: 2501, sv: 13, sc: 1 }, 6: { k: 0, c: 1 } };
  contem(X.dexTxt(), 'desde sempre 275.687 abates, 3.692 capturas, 15 shiny vistos, 1 shiny capturados', 'totais da Pokedex'); contem(X.dexTxt(), '#247: 205.381 abates, 2.501 capturas, 13 vistos, 1 capturados', 'por espécie');
  contem(X.relatorio(), 'farm desde ', 'linha do farm no relatório'); contem(X.relatorio(), 'Pokedex: desde sempre', 'linha da Pokedex no relatório');
});

/* ---------- shiny comprado por uma extra (30/11 18h48, Torchic shiny da CapivaraZen a 1.000) ---------- */
const TORCHIC = { n: 2147, k: 'lance', id: 2357050, m: 'orb', cls: 'shiny', via: 'shiny caro (automático)', p: 1000, qtd: 1, lib: Date.now() + 5000, q: Date.now(), nome: 'Torchic shiny Nv 20 (Q 1,293, P1, IV 114, nota 5,685) por 1.000 Gemas', pid: 203990204, ju: 3500, pes: 2200 };
const TORCHIC_EV = { k: 'marketComprado', id: 2357050, moeda: 'orb', total: 1000, descricao: 'Torchic Nv 20' }; /* o jogo descreve a compra sem a palavra shiny */
caso('30/11 18h48, Torchic shiny comprado pela CapivaraZen: a mensagem da compra diz que comprou, quanto vale e oferece o anúncio com um botão', () => {
  const { X } = extra(2559);
  X.receberSinal(TORCHIC);
  const linha = X.M.sinais[X.M.sinais.length - 1], texto = X.textoGanhou(TORCHIC_EV, linha), botoes = X.botaoAnunciarShiny(TORCHIC_EV, linha);
  contem(texto, 'CapivaraZen comprou Torchic shiny Nv 20', 'mensagem da compra'); contem(texto, 'Vale ~3.500 (pessimista ~2.200)', 'avaliação da compra'); contem(texto, 'Posso anunciar a 3.500?', 'oferta de anúncio');
  igual(botoes[0][0].callback_data, 'cmd:capivarazen anunciar #203990204 3500', 'comando do botão');
  X.receberSinal(Object.assign({}, TORCHIC, { n: 2148, id: 2356800, cls: 'gemas25', nome: 'Gengar Nv 1080 (Q 1,557, P4, IV 130, nota 3,94) por 40 Gemas', pid: 145825226, ju: 150 }));
  igual(X.botaoAnunciarShiny({ k: 'marketComprado', id: 2356800, moeda: 'orb', total: 40, descricao: 'Gengar Nv 1080' }, X.M.sinais[X.M.sinais.length - 1]), null, 'botão em compra que não é shiny');
});
caso('30/11 18h51, o shiny comprado não vira "SHINY na Coleção"; shiny capturado diz que foi captura', () => {
  const { X, avisos } = extra(2559);
  X.M.colecao = [1];
  X.receberSinal(TORCHIC);
  X.M.sinais[X.M.sinais.length - 1][7] = 'pedi 306 ms depois de liberar (worker)';
  const torchic = { id: 203990204, nome: 'Torchic shiny', level: 20, shiny: true, potencia: 1, quality: 1.293, nota: 5.685 };
  X.conferirColecao({ automation: { pokemonTravado: [1, 203990204] }, pokemons: [torchic] });
  igual(avisos.length, 0, 'avisos de Coleção para o shiny comprado');
  X.conferirColecao({ automation: { pokemonTravado: [1, 203990204, 555] }, pokemons: [torchic, Object.assign({}, torchic, { id: 555, nome: 'Larvitar shiny' })] });
  igual(avisos.length, 0, 'avisos na hora da captura (1/12 11h24: espera a avaliação da principal)');
  igual(X.dadosParaPrincipal().cap.map((c) => c.id).join(), '555', 'captura mandada à principal no estado rápido');
  X.receberSinal({ n: 2301, k: 'aval', c: 'Vortek77', pid: 555, v: 900, pes: 600, q: Date.now() });
  igual(avisos.length, 0, 'avaliação endereçada a outra conta');
  X.receberSinal({ n: 2302, k: 'aval', c: 'CapivaraZen', pid: 555, v: 900, pes: 600, q: Date.now() });
  igual(avisos.length, 1, 'avisos para o shiny capturado');
  igual(avisos[0].texto, '✨✨ CapivaraZen capturou um SHINY: Larvitar shiny Nv 20 (P1, Q 1,293, nota 5,685) (#555). Vale ~900 Gemas (pessimista ~600).', 'texto da captura de shiny com a avaliação');
});
caso('ponte: o botão de anunciar da extra vai para o Telegram só no formato exato do comando', () => {
  const relogio = { t: 1e12 }, ouv = [];
  const c = carregar(path.join(RAIZ, 'pokeidle-extra-ponte.user.js'), { guardado: { tgToken: 'tokendeteste', tgChat: '1' }, antes: (j) => { j.Date = class extends Date { static now() { return relogio.t; } }; j.addEventListener = (tipo, fn) => { if (tipo === 'message') ouv.push(fn); }; } });
  const aviso = (texto, botoes) => { for (const fn of ouv) fn({ origin: 'https://pokeidle.io', data: { pokeidleExtraAviso: { conta: 'CapivaraZen', texto, quando: relogio.t, botoes } } }); return JSON.parse(c.pedidos[c.pedidos.length - 1].data); };
  const bom = aviso('comprou A', [[{ text: '✅ Anunciar a 3.500', callback_data: 'cmd:capivarazen anunciar #203990204 3500' }]]);
  igual(bom.reply_markup.inline_keyboard[0][0].callback_data, 'cmd:capivarazen anunciar #203990204 3500', 'botão enviado');
  igual(aviso('comprou B', [[{ text: 'x', callback_data: 'cmd:capivarazen comprar anuncio 1 999999' }]]).reply_markup, undefined, 'botão com outro comando');
  igual(aviso('comprou C', [[{ text: 'x', callback_data: 'ok:123' }]]).reply_markup, undefined, 'botão de outro tipo');
});

caso('7/12, auditoria H1: a ponte só aceita aviso e pulso vindos da própria página do jogo (um quadro de outro site não consegue mandar mensagem com cara de bot ao Telegram dela)', () => {
  const relogio = { t: 1e12 }, ouv = [];
  const c = carregar(path.join(RAIZ, 'pokeidle-extra-ponte.user.js'), { guardado: { tgToken: 'tokendeteste', tgChat: '1' }, antes: (j) => { j.Date = class extends Date { static now() { return relogio.t; } }; j.addEventListener = (tipo, fn) => { if (tipo === 'message') ouv.push(fn); }; } });
  const mandar = (origin, texto) => { for (const fn of ouv) fn({ origin, data: { pokeidleExtraAviso: { conta: 'CapivaraZen', texto, quando: relogio.t, botoes: [[{ text: '✅ Anunciar a 5.000', callback_data: 'cmd:capivarazen anunciar #203990204 1' }]] } } }); };
  const antes = c.pedidos.length;
  mandar('https://outro-site.example', 'comprou X (falso)');
  igual(c.pedidos.length, antes, 'aviso de outra origem não vira mensagem');
  mandar('https://pokeidle.io', 'comprou Y');
  igual(c.pedidos.length, antes + 1, 'aviso da página do jogo continua indo');
});

/* ---------- aba travada volta sozinha (1/12, pedido dela para a viagem) ---------- */
caso('1/12, jogo sem mandar nada há mais de 6 minutos: recarrega só se o site do jogo responde, uma vez a cada 15 minutos (principal e extras)', () => {
  const montar = (arquivo, guardado) => {
    const relogio = { t: 1.7e12 }, est = { recargas: 0, site: 200 };
    const c = carregar(path.join(RAIZ, arquivo), { tela: { '#tr-gemas': '857', '#tr-gold': '10000000', '#tr-nick': 'biafontenelle' }, guardado,
      antes: (j) => { j.Date = class extends Date { static now() { return relogio.t; } }; j.location.reload = () => { est.recargas++; }; j.fetch = () => ({ then(f) { if (est.site) f({ status: est.site }); return { catch() {} }; } }); } });
    return { relogio, est, socorro: c.T ? c.T.socorroDaAba : c.exportado.socorroDaAba };
  };
  for (const [nome, arquivo, guardado] of [['principal', 'pokeidle-monitor.user.js', { tgChat: '1' }], ['extra', 'pokeidle-extra-ponte.user.js', { tgToken: 'tokendeteste', tgChat: '1' }]]) {
    const m = montar(arquivo, guardado);
    m.relogio.t += 5 * 60e3; m.socorro(); igual(m.est.recargas, 0, nome + ': recarga com 5 minutos de silêncio');
    m.relogio.t += 2 * 60e3; m.est.site = 0; m.socorro(); igual(m.est.recargas, 0, nome + ': recarga sem internet');
    m.est.site = 200; m.socorro(); igual(m.est.recargas, 1, nome + ': recarga com o site respondendo');
    m.relogio.t += 10 * 60e3; m.socorro(); igual(m.est.recargas, 1, nome + ': segunda recarga antes de 15 minutos');
    m.relogio.t += 6 * 60e3; m.socorro(); igual(m.est.recargas, 2, nome + ': segunda recarga depois de 15 minutos');
  }
});

/* ---------- estado rápido das extras (1/12, pedido dela: informação entre as contas quase instantânea; extra parada avisada em 5 a 10 minutos) ---------- */
caso('1/12, estado da extra: chega pelo arquivo pequeno, dado mais velho não passa por cima, e conta sem sinal há mais de 7 minutos gera um aviso só e a marca sai na volta', () => {
  const relogio = { t: 1.7e12 };
  const c = carregar(path.join(RAIZ, 'pokeidle-monitor.user.js'), { tela: { '#tr-gemas': '857', '#tr-gold': '10000000', '#tr-nick': 'biafontenelle' }, guardado: { tgChat: '1', ghChave: 'chavedeteste', familiaNicks: ['CapivaraZen'] }, antes: (j) => { j.Date = class extends Date { static now() { return relogio.t; } }; } });
  const T = c.T, estado = (em, orbs) => '\nDADOS ' + JSON.stringify({ v: 1, nick: 'CapivaraZen', em, versao: '1.67', orbs, gold: 1, pk: [], an: [] }) + '\n';
  const ler = (status, texto) => { T.lerEstadoExtras(); c.pedidos.filter((p) => /estado\/CapivaraZen\.json/.test(p.url)).pop().onload({ status, responseText: texto || '', responseHeaders: 'etag: "e' + relogio.t + '"\r\n' }); };
  const avisos = () => c.pedidos.filter((p) => /sendMessage/.test(p.url)).map((p) => JSON.parse(p.data).text).filter((t) => /^🔌 CapivaraZen/.test(t));
  ler(200, estado(relogio.t, 1508)); igual(T.extrasDados().CapivaraZen.orbs, 1508, 'saldo lido do estado');
  ler(200, estado(relogio.t - 10 * 60e3, 2559)); igual(T.extrasDados().CapivaraZen.orbs, 1508, 'dado mais velho não substitui o mais novo');
  relogio.t += 5 * 60e3; ler(304); T.vigiaExtras(); igual(avisos().length, 0, 'aviso com 5 minutos sem sinal');
  relogio.t += 3 * 60e3; ler(304); T.vigiaExtras(); igual(avisos().length, 1, 'aviso com 8 minutos sem sinal'); contem(avisos()[0], 'parou de dar sinal há 8 min', 'texto do aviso');
  relogio.t += 5 * 60e3; ler(304); T.vigiaExtras(); igual(avisos().length, 1, 'aviso repetido');
  relogio.t += 60e3; ler(200, estado(relogio.t, 1508)); igual(!!c.guardado.get('extrasMudas').CapivaraZen, true, 'conta marcada como parada'); T.vigiaExtras(); igual(!!c.guardado.get('extrasMudas').CapivaraZen, false, 'marca de parada depois da volta'); /* a mensagem da volta fica na fila de envio atrás da primeira, que no teste não tem resposta do Telegram */
});

/* ---------- shiny com erro de digitação no preço (29/11 Leafeon a 15, 30/11 Kabutops a 8) ---------- */
caso('1/12, decisão dela: shiny a até 10% da menor estimativa é caso forte mesmo com a IA e o modelo discordando; acima disso a discordância continua barrando', () => {
  const { T } = principal(1165, REGRA_CHEIA);
  igual(T.shinyForte(true, 8, 6000, 12132, 4500), true, 'Kabutops shiny a 8 Gemas (30/11 22h54)');
  igual(T.shinyForte(true, 15, 7000, 15737, 4800), true, 'Leafeon shiny a 15 Gemas (29/11 11h43)');
  igual(T.shinyForte(true, 1090, 4800, 2233, 2800), false, 'Sceptile shiny a 1.090 (28/11), 39% do pessimista');
  igual(T.shinyForte(true, 820, 3600, 2067, 2400), false, 'Staravia shiny a 820 (29/11), 34% do pessimista');
  igual(T.shinyForte(true, 80, 3800, 4527, 2700), true, 'Numel shiny a 80 (30/11 23h56), já era caso forte');
  igual(T.shinyForte(true, 2000, 6500, 9265, 4800), true, 'Rhyperior shiny a 2.000 (1/12 00h07), já era caso forte');
  igual(T.shinyForte(false, 8, 6000, 12132, 4500), false, 'sem o "compraria" da IA não é caso forte');
  igual(T.shinyForte(true, 451, 6000, 12132, 4500), false, 'logo acima de 10% do pessimista, com discordância');
});

/* ---------- mensagens iguais nas quatro contas (1/12 05h47: "as extras mostram uma coisa e a principal outra") ---------- */
caso('1/12, nome do pokemon nas mensagens: mesmo molde na principal e nas extras, e shiny aparece escrito', () => {
  const { T } = principal(857), { X } = extra(1500);
  const torchic = { id: 203990204, nome: 'Torchic', level: 20, potencia: 1, quality: 1.293, nota: 5.685, shiny: true };
  igual(T.nomeAnuncio({ ficha: torchic }), 'Torchic shiny Nv 20 (P1, Q 1,293, nota 5,685)', 'nome no anúncio da principal');
  igual(X.descAn({ tipo: 'pokemon', ficha: torchic, pokemonId: 203990204 }).replace(/ #\d+$/, ''), 'Torchic shiny Nv 20 (P1, Q 1,293, nota 5,685)', 'nome no anúncio da extra');
  igual(X.nomeCompra(torchic), 'Torchic shiny Nv 20', 'nome na compra, com a ficha');
  igual(X.nomeCompra(null, 'Roserade Nv 1594 (P1, Q 1,2)'), 'Roserade Nv 1594', 'nome na compra, sem a ficha');
  igual(T.nomeAnuncio({ ficha: { nome: 'Lucario', level: 838, potencia: 2, quality: 1.8, nota: 3.663 } }), 'Lucario Nv 838 (P2, Q 1,8, nota 3,663)', 'pokemon comum');
});

/* ---------- lives 1.50 e monitor 2.121.0: Capture Boost da Twitch ligado direto (15/12 11h44, pedido dela) ---------- */
caso('15/12, pedido dela ("quero deixar o boost de capture da Twitch ligado 24 horas sem parar, que nem o que já tem do XP ... quando tá faltando 3 horas, ele faz um novo resgate"): quando o Capture automático resgata', () => {
  const L = require(path.join(RAIZ, 'pokeidle-lives.user.js')), t = 1.8e12, H = 3600e3, MIN = 60e3;
  igual(L.capturaAutoQuer({ t: t - MIN, fim: t + 2.5 * H }, t, 0, t + 8 * H).quer, true, 'faltam 2,5 h: resgata');
  igual(L.capturaAutoQuer({ t: t - MIN, fim: 0 }, t, 0, t + 8 * H).quer, true, 'sem Capture nenhum: resgata');
  igual(L.capturaAutoQuer({ t: t - MIN, fim: t + 3.5 * H }, t, 0, t + 8 * H).quer, false, 'faltam 3,5 h: espera');
  igual(L.capturaAutoQuer({ t: t - 20 * MIN, fim: t + H }, t, 0, t + 8 * H).quer, false, 'leitura do jogo com mais de 15 min: não decide');
  igual(L.capturaAutoQuer(null, t, 0, t + 8 * H).quer, false, 'sem leitura do jogo: não decide');
  igual(L.capturaAutoQuer({ t: t - MIN, fim: t + H }, t, t - 30 * MIN, t + 8 * H).quer, false, 'tentou há 30 min: espera os 45 (o jogo às vezes demora a mostrar a hora)');
  igual(L.capturaAutoQuer({ t: t - MIN, fim: t + H }, t, t - 50 * MIN, t + 8 * H).quer, true, 'tentou há 50 min e o jogo ainda não mostra: tenta de novo');
  igual(L.capturaAutoQuer({ t: t - MIN, fim: t + H }, t, 0, t + 2 * H).motivo, 'o XP da Twitch vai primeiro', 'o XP nunca fica atrás do Capture');
  const e = L.lerEstadoJogo(JSON.stringify({ estado: { servidorAgora: t, twitch: { oficiais: [{ login: 'kennzy', ativo: true }], recompensas: [{ tipo: 'xp', custo: 300 }], bonus: { xp: t + 5 * H, captura: t + 2 * H, shiny: 0 }, vinculado: true } } }));
  igual(e.tw.fimCaptura, t + 2 * H, 'o fim do Capture vem da mensagem do jogo (twitch.bonus.captura)'); igual(e.tw.fimXp, t + 5 * H, 'o fim do XP segue igual');
  igual(L.lerOrdemTexto('resgatar captura sempre', t).autoCaptura, true, 'comando que liga'); igual(L.lerOrdemTexto('resgatar captura parar', t).autoCaptura, false, 'comando que desliga');
  igual(L.lerOrdemTexto('resgatar captura 10h', t).h, 10, 'a ordem avulsa de Capture continua valendo'); igual(L.lerOrdemTexto('resgatar shiny 5h', t).tipo, 'lure', 'a ordem de Shiny Boost continua valendo');
});
caso('13/12 12h24 e 07h44 (anotado pelo assistente): resgate dado como falho quando deu certo, porque entraram pontos de assistir na espera (59.600 → 54.610 num pacote de 5.000; 60.640 → 57.650 num de 3.000)', () => {
  const L = require(path.join(RAIZ, 'pokeidle-lives.user.js'));
  igual(L.saldoCaiu(59600, 54610, 5000), true, 'Capture 10 h de 13/12: caiu 4.990'); igual(L.saldoCaiu(60640, 57650, 3000), true, 'XP 10 h de 13/12: caiu 2.990');
  igual(L.saldoCaiu(59600, 54670, 5000), true, 'um baú e dois tiques na espera'); igual(L.saldoCaiu(59600, 59600, 5000), false, 'saldo parado é falha'); igual(L.saldoCaiu(59600, 59610, 500), false, 'saldo que só subiu é falha');
  igual(L.saldoCaiu(1000, 840, 200), true, 'Kick 1 h com 40 pontos entrando'); igual(L.saldoCaiu(1000, 900, 200), false, 'metade do custo não conta'); igual(L.saldoCaiu(1000, null, 200), false, 'sem leitura do saldo é falha');
});
caso('15/12, decisão dela ("quando tiver um dia de passe que tenha algum dos boosts, a única coisa que tem que fazer é resgatar o shine boost na Twitch e nada mais"): a Beast Ball do dia de Passe não segue mais o Capture da Twitch', () => {
  const { T } = principal(10438, {}), t = Date.now(), H = 3600e3;
  igual(T.fimDoBoostDaBeast({ captura: t + 4 * H, shiny: 0 }, { captura: t + 20 * H, shiny: t + 5 * H }), t + 5 * H, 'vale o maior entre o Passe e o Shiny Boost da Twitch');
  igual(T.fimDoBoostDaBeast({ captura: 0, shiny: 0 }, { captura: t + 20 * H, shiny: 0 }), 0, 'só o Capture da Twitch ligado não segura a Beast');
  igual(T.fimDoBoostDaBeast(null, null), 0, 'sem dados não inventa fim');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  igual(/tipos = \['lure'\]/.test(fonte), true, 'em dia de Passe a ordem à Twitch é só de Shiny Boost'); igual(fonte.indexOf("tipos = ['captura', 'lure']"), -1, 'o pedido de Capture em dia de Passe saiu');
});

/* ---------- lives: resgate de XP que falha sempre na mesma aba (1/12, Twitch sem XP das 02h35 às 05h30) ---------- */
caso('1/12 02h09, resgate da Twitch falhou no surskity11 (chat recolhido): a tentativa seguinte vai para outro canal que paga, e depois de 2 horas a ordem volta ao normal', () => {
  const L = require(path.join(RAIZ, 'pokeidle-lives.user.js')), t = 1.7e12;
  const cs = [{ c: 'surskity11', aba: 'tw1', vivo: true, pts: 35980 }, { c: 'kennzy', aba: 'tw2', vivo: true, pts: 25590 }, { c: 'faturetosl', aba: null, vivo: false, pts: 32910 }];
  igual(L.ordenarCanaisDoResgate(cs, null, t)[0].c, 'surskity11', 'canal escolhido sem falha');
  igual(L.ordenarCanaisDoResgate(cs, { c: 'surskity11', t: t - 20 * 60e3 }, t)[0].c, 'kennzy', 'canal escolhido 20 min depois da falha');
  igual(L.ordenarCanaisDoResgate(cs, { c: 'surskity11', t: t - 20 * 60e3 }, t)[2].c, 'surskity11', 'canal que falhou no fim da fila');
  igual(L.ordenarCanaisDoResgate(cs, { c: 'surskity11', t: t - 3 * 3600e3 }, t)[0].c, 'surskity11', 'canal escolhido 3 h depois da falha');
  igual(L.ordenarCanaisDoResgate([cs[0]], { c: 'surskity11', t }, t)[0].c, 'surskity11', 'único canal que paga continua sendo tentado');
});

caso('1/12 06h26, print dela: com o chat da Twitch recolhido a seta se chama só "Expand"; o resgate clica nela, e nunca na lista de canais nem na seta que recolhe', () => {
  const L = require(path.join(RAIZ, 'pokeidle-lives.user.js'));
  const tela = [{ alvo: 'side-nav-arrow', nome: 'Expand Side Nav' }, { alvo: '', nome: 'Follow' }, { alvo: '', nome: 'Expand' }];
  igual(L.botaoQueAbreOChat(tela).nome, 'Expand', 'botão clicado com o chat recolhido');
  igual(L.botaoQueAbreOChat([{ alvo: 'right-column__toggle-collapse-btn', nome: 'Expandir chat' }]).nome, 'Expandir chat', 'botão clicado pelo alvo da Twitch');
  igual(L.botaoQueAbreOChat([{ alvo: 'right-column__toggle-collapse-btn', nome: 'Collapse Chat' }, { alvo: 'side-nav-arrow', nome: 'Expand Side Nav' }]), null, 'com o chat aberto não clica em nada');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-lives.user.js'), 'utf8');
  contem(fonte, 'if (!visiveis().length) {', '1/12 14h28: abre o chat quando o resumo dos pontos existe mas está escondido (a 1.43 só abria quando ele não existia, e o resgate parou 5 vezes)');
  contem(fonte, "chat recolhido e sem botão de expandir; botões parecidos: ", 'quando não acha a seta, grava os botões parecidos para o relatório');
});

caso('8/12 14h02, Kick: a hora paga às 13h02 em axt não apareceu no jogo e o resgate automático parou por 2 h. Às 15h50 tirei a pausa (lives 1.48). Editado em 8/12 16h55: sem a pausa foram pagas 3 horas (15h57, 16h19 e 16h41, 600 pontos) e nenhuma entrou: o XP por abate da principal ficou em 727 mil (com a Kick ligada é 836 mil). A pausa voltou. Decisão dela das 17h49 (Noronha): conferir pela mensagem do jogo e também pelo contador da tela do jogo', () => {
  const L = require(path.join(RAIZ, 'pokeidle-lives.user.js')), dia = (h, m) => new Date(2026, 11, 8, h, m).getTime(), hm = (t) => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const lista = L.entregasDoResgate([{ t: dia(12, 26), h: 1, c: 'mecmeno' }, { t: dia(13, 2), h: 1, c: 'axt' }], [{ t: dia(11, 37), fim: dia(13, 24) }, { t: dia(13, 1), fim: dia(14, 24) }], dia(14, 5));
  igual(lista.map((x) => x.estado).join(', '), 'entregue, não entregue', 'a hora das 13h02 não foi entregue');
  const agora = dia(14, 5), msg = { t: agora - 60e3, em: dia(13, 50), kk: dia(14, 24) }, tela = { t: agora - 30e3, kk: dia(14, 24) };
  igual(L.fimPelasDuasLeituras(msg, tela, 'kk', agora).fim, dia(14, 24), 'as duas leituras dizem 14h24');
  igual(L.fimPelasDuasLeituras(msg, { t: agora - 30e3, kk: dia(15, 24) }, 'kk', agora).fim, dia(15, 24), 'se só o contador da tela mostrar a hora, ela conta como creditada');
  igual(L.fimPelasDuasLeituras({ t: agora - 60e3, kk: dia(15, 24) }, tela, 'kk', agora).fim, dia(15, 24), 'se só a mensagem do jogo mostrar a hora, ela conta como creditada');
  igual(L.fimPelasDuasLeituras(msg, { t: agora - 30e3, kk: null }, 'kk', agora).fim, dia(14, 24), 'sem o contador na tela vale a mensagem');
  igual(L.fimPelasDuasLeituras({ t: agora - 20 * 60e3, kk: dia(14, 24) }, { t: agora - 16 * 60e3, kk: dia(14, 24) }, 'kk', agora).fim, null, 'leitura com mais de 15 min não vale: sem leitura não há resgate');
  igual(L.leiturasTxt(L.fimPelasDuasLeituras(msg, { t: agora - 30e3, kk: 0 }, 'kk', agora), agora, hm), 'mensagem do jogo (recebida às 13:50): até 14:24; contador da tela do jogo: sem bônus', 'texto que vai para o diário e o relatório');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-lives.user.js'), 'utf8');
  contem(fonte, "motivo: 'o jogo não mostrou as horas resgatadas em 60 min'", 'hora paga que nenhuma das duas leituras mostra em 60 min pausa o resgate automático por 2 h');
  contem(fonte, "gravar('tela_bonus'", 'o contador da tela do jogo é guardado a cada minuto');
  igual((fonte.match(/Number\(j(ogo|b0?)?\[o?\.?p\]\)/g) || []).length, 0, 'lugares que ainda decidem só pela mensagem do jogo');
});

caso('1/12 09h55, Vortek77: o anúncio do Larvitar venceu e ele foi reanunciado a 284; a conta não pode avisar "vendeu por 299". Venda só com o histórico de vendas da conta (ideia dela, 11h16)', () => {
  const { X, avisos } = extra(1626), agora = Date.now();
  X.M.sumidos = [{ pid: 232902037, nome: 'Larvitar Nv 51 (P4, Q 1,8, nota 3,624)', preco: 299, moeda: 'orb', em: agora - 12 * 60e3, venceu: true }];
  X.S.pk = new Map(); X.S.pkEm = agora;
  X.S.meus = [{ id: 2398239, tipo: 'pokemon', pokemonId: 232902037, preco: 284, moeda: 'orb', ficha: { id: 232902037, nome: 'Larvitar', level: 51 } }]; X.S.meusEm = agora - 60e3;
  X.conferirSumidos();
  igual(avisos.filter((a) => /vendeu/.test(a.texto || a)).length, 0, 'avisos de venda com o pokemon anunciado de novo');
  igual(X.M.sumidos.length, 0, 'pendências depois de conferir');
  X.M.sumidos = [{ pid: 232902037, nome: 'Larvitar Nv 51 (P4, Q 1,8, nota 3,624)', preco: 299, moeda: 'orb', em: agora - 12 * 60e3, venceu: false }];
  X.S.meus = []; X.S.meusEm = agora - 60e3;
  X.conferirSumidos();
  igual(avisos.filter((a) => /vendeu/.test(a.texto || a)).length, 0, 'aviso de venda só porque o pokemon saiu da conta (antes de olhar o histórico de vendas)');
  X.vendasDaConta([{ id: 1, pokemonId: 999, bruto: 50, moeda: 'orb', em: agora }]);
  igual(avisos.filter((a) => /vendeu/.test(a.texto || a)).length, 0, 'aviso de venda com o histórico sem esse pokemon');
  X.vendasDaConta([{ id: 2, pokemonId: 232902037, bruto: 284, moeda: 'orb', em: agora - 60e3 }]);
  igual(avisos.filter((a) => /vendeu Larvitar Nv 51.*por 284 Gemas/.test(a.texto || a)).length, 1, 'aviso de venda confirmado pelo histórico da conta, com o preço real');
  igual(X.M.sumidos.length, 0, 'pendências depois da venda confirmada');
});

caso('1/12 11h14, pedido dela: anúncio que venceu e voltou ao Mercado diz "reanunciou", e venda, anúncio e custo saem no mesmo molde na principal e nas extras (18/12 11h24, decisão dela: a mensagem passa a ser "🔁 Reanúncio · CONTA: ... venceu sem vender e voltou ao Mercado", uma função só, igual nas quatro contas)', () => {
  const fs = require('fs'), mon = fs.readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8'), ext = fs.readFileSync(path.join(RAIZ, 'pokeidle-extra.user.js'), 'utf8');
  for (const [nome, txt] of [['monitor', mon], ['extra', ext]]) {
    contem(txt, "'🔁 Reanúncio · ' + conta + ': ' + nomePk + ' (#' + pid + ') venceu sem vender e voltou ao Mercado a '", nome + ': mensagem de reanúncio');
    igual(txt.indexOf(' reanunciou '), -1, nome + ': o texto antigo saiu');
    contem(txt, "' Captura desta conta, sem custo.'", nome + ': texto de captura');
    contem(txt, "capturou um SHINY: ", nome + ': captura de shiny');
  }
  igual(/Captura sua, sem custo|Você capturou um SHINY|lucro de ~' \+ gemasTxt\(Math\.round\(liquido\(a\.preco\)/.test(mon), false, 'textos antigos da principal ainda no código');
  const { T } = principal(1443);
  igual(T.nomeAnuncio({ ficha: { nome: 'Tyranitar', level: 2025, potencia: 3, quality: 1.5, nota: 3.9 } }) + ' (#7)', 'Tyranitar Nv 2025 (P3, Q 1,5, nota 3,9) (#7)', 'nome do pokemon na venda da principal, igual ao das extras');
});

caso('1/12 11h24, pedido dela: toda captura que vai para a Coleção sai numa mensagem só, com ficha, código e avaliação, e o texto é o mesmo na principal e nas extras', () => {
  const { X, avisos } = extra(1626), { T } = principal(1443);
  const pupitar = { id: 777, nome: 'Pupitar', level: 40, potencia: 4, quality: 1.566, nota: 3.697, shiny: false };
  const esperado = '📥 CapivaraZen capturou Pupitar Nv 40 (P4, Q 1,566, nota 3,697) (#777). Vale ~200 Gemas no Nv 50 (pessimista ~114).';
  igual(X.textoCaptura('CapivaraZen', pupitar, 777, { v: 200, pes: 114 }), esperado, 'texto da extra');
  igual(T.textoCaptura('CapivaraZen', pupitar, 777, { v: 200, pes: 114 }), esperado, 'texto da principal, igual ao da extra');
  igual(T.textoCaptura('Principal', Object.assign({}, pupitar, { level: 55 }), 777, { v: 0, pes: 0 }), '📥 Principal capturou Pupitar Nv 55 (P4, Q 1,566, nota 3,697) (#777). Sem vendas parecidas para avaliar.', 'sem vendas parecidas');
  igual(T.textoCaptura('Principal', Object.assign({}, pupitar, { shiny: true }), 777, { v: 3000, pes: 0 }), X.textoCaptura('Principal', Object.assign({}, pupitar, { shiny: true }), 777, { v: 3000, pes: 0 }), 'shiny: mesmo texto nos dois scripts');
  X.M.colecao = [1];
  X.conferirColecao({ automation: { pokemonTravado: [1, 777] }, pokemons: [pupitar] });
  igual(avisos.length, 0, 'aviso na hora da captura');
  X.M.capPend[0].em = Date.now() - 4 * 60e3; X.capturasSemResposta();
  igual(avisos.map((a) => a.texto).join('|'), '📥 CapivaraZen capturou Pupitar Nv 40 (P4, Q 1,566, nota 3,697) (#777).', 'sem resposta da principal em 3 min: sai sem a avaliação, uma vez só');
  igual(X.M.capPend.length, 0, 'capturas pendentes depois do aviso');
});

caso('1/12 11h56, print dela: seis comandos colados numa mensagem só são executados um por linha, em vez de cair na IA (2/12: os comandos de coach e scout viraram "ordem" e "ordens")', () => {
  const { T, pedidos } = principal(1443);
  const antes = pedidos.length;
  T.tgComando('ordens teto 3500\nordens esticado 3700\nordens tolerancia 5\nordens reserva 3300\nordens\nordens parar', {});
  igual(pedidos.slice(antes).filter((x) => /api\.anthropic|openai|messages/.test(String(x.url || ''))).length, 0, 'consultas à IA para uma mensagem que é só comando');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  contem(fonte, 'const COMANDO_DE_LINHA = /^\\/?(ordem|ordens|vigiar|casa|cautela|chave|reforco|giro|mudar|anunciar|cancelar|preco|fixar|soltar|hunt|ativo|pausar|retomar|capivara|coxinha|vortek|mercado|freio|descida|comprar|descer|desce|escoar|coach|prey|torre|ia|depot)\\b/', 'regra das várias linhas de comando (19/12: "torre" entrou com a subida automática; 18/12: "descer", "escoar", "coach", "prey", "ia" e "depot" entraram, dois "descer" numa mensagem caíram na IA em 15/12; 7/12 19h18: "mercado", "freio", "descida" e "comprar" entraram, ela mandou duas buscas numa mensagem e caíram na IA; 12h02: vale para os comandos em geral; 6/12: "giro" entrou com a regra de shiny por giro; 3/12 05h51: "vigiar" entrou, ela mandou três "vigiar tirar" numa mensagem e o bot não entendeu)');
  contem(fonte, 'nunca deve dizer que não existem', 'aviso à IA sobre os comandos de ordem e chave');
});

caso('1/12 15h14, Charmander shiny de 1.115 Gemas: shiny comprado pela principal avisa uma vez só, com o valor e a oferta de anúncio (3/12 09h50, decisão dela: o valor é o da função única de preço de shiny, o menor entre a IA e o modelo)', () => {
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  igual(/Levei o shiny caro/.test(fonte), false, 'a segunda mensagem ("Levei o shiny caro... Diga o preço") ainda existe');
  contem(fonte, "'. Posso anunciar a ' + fmt(av.valor) + '? Você recebe ~'", 'oferta de anúncio na mensagem de compra do shiny, como nas extras');
  contem(fonte, "() => tgComando('anunciar #' + p.id + ' ' + av.valor, {})", 'o botão manda o comando de anunciar pelo valor que justificou a compra');
});

caso('1/12 16h17, pedido dela: mensagem privada de amigo vira aviso no Telegram com o texto (conversa com o yetz sobre o Charmander shiny); a mensagem dela mesma não avisa', () => {
  const { T } = principal(491);
  igual(T.textoDm('biafontenelle', 'yetz', 'quanto?', 0), '✉️ biafontenelle: mensagem privada de yetz\n"quanto?"', 'texto do aviso');
  contem(T.textoDm('biafontenelle', 'yetz', JSON.stringify({ pokemonId: 176128009, nome: 'Charmander', level: 20, shiny: true }), 2), 'mostrou um pokemon: Charmander shiny Nv 20 (#176128009)', 'ficha compartilhada');
  T.amigoEvento(JSON.stringify({ t: 'amigos', dm: { id: 1146292, de: 'biafontenelle', deId: 108877, para: 'yetz', texto: 'tem interesse de comprar ?', ts: 1796149324868 } }));
  igual(T.est('dmVisto', {}).yetz, 1796149324868, 'a mensagem dela só marca a conversa como vista');
  T.amigoEvento(JSON.stringify({ t: 'amigos', dm: { id: 1146300, de: 'yetz', deId: 16659, para: 'biafontenelle', texto: 'quanto?', ts: 1796149999000 } }));
  igual(T.est('dmVisto', {}).yetz, 1796149999000, 'a resposta dele foi tratada');
  T.amigoEvento(JSON.stringify({ t: 'amigos', lista: [{ id: 16659, nick: 'yetz', naoLidas: 1, ultimaDm: 1796149999000 }] }));
  igual(T.est('dmVisto', {}).yetz, 1796149999000, 'a lista com a mesma mensagem não avisa de novo');
});

/* 2/12 06h06, decisão dela: o Coach de uma vaga deu lugar às ordens de reforço (uma função só, várias ordens ao mesmo tempo, nada cravado). O caso de 1/12 16h18 (ajuste do Coach responde com uma linha) saiu junto com o Coach. */
function timeDeTeste() {
  const fx = require('./time-pvp-0112.json'), { T, enviados } = carregar(path.join(RAIZ, 'pokeidle-monitor.user.js'), {});
  const esp = new Map(); for (const e of fx.especies) esp.set(e.pokeId, { b6: [e.baseHp, e.baseAtk, e.baseDef, e.baseSpAtk, e.baseSpDef, e.baseSpeed], hp: e.baseHp, atk: e.baseAtk, spAtk: e.baseSpAtk, tipos: [e.type1, e.type2].filter(Boolean) });
  T.testePvp({ todos: new Map(fx.time.map((p) => [p.id, p])), quando: Date.now() }, esp); T.salvar('timePvp', fx.time.map((p) => p.id)); T.salvar('v3Faixas', require('./faixas-pvp-0212.json'));
  const POT = [1, 1, 1.05, 1.1, 1.25, 2];
  const ficha = (nome, level, pot, q, iv, shiny) => { const e = fx.especies.find((x) => x.name === nome), b = [e.baseHp, e.baseAtk, e.baseDef, e.baseSpAtk, e.baseSpDef, e.baseSpeed], st = {};
    ['hp', 'atk', 'def', 'spAtk', 'spDef', 'speed'].forEach((k, i) => { st[k] = Math.round((b[i] + 2 * iv) * (level / 100) * Math.pow(q, i === 0 || i === 5 ? 0.95 : 0.8) * POT[pot] * (shiny ? 3 : 1)); });
    return { id: 990000 + level, speciesId: e.pokeId, nome, tipos: [e.type1, e.type2].filter(Boolean), level, quality: q, potencia: pot, shiny: !!shiny, stats: st }; };
  const fichaIv = (nome, level, pot, q, ivs) => { const f = ficha(nome, level, pot, q, 1), e = fx.especies.find((x) => x.name === nome), b = [e.baseHp, e.baseAtk, e.baseDef, e.baseSpAtk, e.baseSpDef, e.baseSpeed];
    ['hp', 'atk', 'def', 'spAtk', 'spDef', 'speed'].forEach((k, i) => { f.stats[k] = Math.round((b[i] + 2 * ivs[i]) * (level / 100) * Math.pow(q, i === 0 || i === 5 ? 0.95 : 0.8) * POT[pot]); }); return f; };
  return { T, enviados, fx, ficha, fichaIv };
}
const ordemT = (funcao, vaga) => ({ n: 1, funcao, vaga, ate: 5000, rende: 1.1, especies: [], fora: [], modo: 'auto' });

/* 2/12 19h08, decisão dela: a ordem usa a conta com que o Claude escolheu o Golem e o Tyranitar (força do time contra a faixa do ranking e contra os adversários recentes), não mínimos por função. Os casos de 1/12 e 2/12 que mediam "aguenta 1,5 vez" e "bate 1,2 vez" foram reescritos. */
caso('ordem de reforço, tanque na vaga do Garchomp (time real de 1/12, rivais das posições 401 a 600 de 2/12): a Blissey Nv 1453 P5 de Defesa base 10 não sobe a força do time (furo 3 da vistoria); o Rhyperior Nv 1609 P5 sobe', () => {
  const { T, ficha } = timeDeTeste(), o = ordemT('tanque', 'garchomp');
  igual(T.reforcoMede(o, ficha('Blissey', 1453, 5, 1.5, 16)).nao, 'não sobe a força do time', 'Blissey: a defesa torta não passa');
  const r = T.reforcoMede(o, ficha('Rhyperior', 1609, 5, 1.585, 16));
  igual(!r.nao && r.ganho > 1.2 && r.sai.nome === 'Garchomp', true, 'Rhyperior sobe a força do time em mais de 20%');
  igual(T.reforcoMede(o, ficha('Glaceon', 2064, 5, 1.096, 16)).nao, 'não é tanque', 'atirador não entra em ordem de tanque');
});

caso('ordem de reforço, atirador na vaga do Chandelure: shiny pode servir (2/12, ela: não existe critério contra shiny); Glaceon Nv 2064 P5 não sobe o time contra a faixa (tipo ruim); espécie repetida é recusa (2/12 16h40, ela: não quer dois da mesma espécie; muda o aviso de 14h22)', () => {
  const { T, ficha } = timeDeTeste(), o = ordemT('atirador', 'chandelure');
  for (const c of [['Numel', 2279, 1, 1.3, 16, true], ['Glaceon', 1500, 1, 1.1, 16, true]]) { const r = T.reforcoMede(o, ficha(...c)); igual(!r.nao && r.ganho > 1.1, true, c[0] + ' shiny sobe a força do time'); }
  igual(T.reforcoMede(o, ficha('Glaceon', 2064, 5, 1.096, 16)).nao, 'não sobe a força do time', 'Glaceon comum');
  igual(T.reforcoMede(o, ficha('Roserade', 2500, 5, 1.8, 32)).nao, 'espécie repetida no time', 'segundo Roserade');
  igual(T.reforcoMede(Object.assign({}, o, { especies: ['jynx'] }), ficha('Glaceon', 2064, 5, 1.096, 16)).nao, 'fora das espécies pedidas', 'filtro de espécies da ordem');
});

caso('2/12 19h08, a conta da ordem é a do Claude: o Tyranitar Nv 2949 P1 Q 1,8 no lugar do Tyranitar sobe o time em 30% (a conta feita por fora, em Python, deu 1,295) e a 800 Gemas rende 1,38 a cada 1.000; o Golem Nv 2351 P4 no lugar do Garchomp sobe pouco contra a faixa e não passa pelo preço; ordem nova nasce com rende 1,1', () => {
  const { T, fichaIv } = timeDeTeste(), perto = (v, alvo, txt) => igual(Math.abs(v / alvo - 1) < 0.01, true, txt + ' (deu ' + v.toFixed(4) + ', esperado perto de ' + alvo + ')');
  const ty = T.reforcoMede(ordemT('tanque', 'tyranitar'), fichaIv('Tyranitar', 2949, 1, 1.8, [26, 29, 32, 4, 16, 32]), 800);
  perto(ty.ganho, 1.296, 'ganho do Tyranitar'); perto(ty.rende, 1.383, 'rende do Tyranitar a 800'); perto(ty.poder, 208000, 'Poder de luta do Tyranitar Nv 2949');
  igual(T.reforcoMede(ordemT('tanque', 'garchomp'), fichaIv('Golem', 2351, 4, 1.737, [13, 24, 18, 17, 30, 31]), 1200).nao, 'rende pouco pelo preço', 'Golem a 1.200');
  T.comandoOrdem('ordem atirador chandelure 1300'); const o = T.reforcoCfg().ordens[0];
  igual(o.rende, 1.1, 'padrão da ordem'); igual(o.aguenta, undefined, 'os mínimos por função saíram');
  T.comandoOrdem('ordem ' + o.n + ' rende 1,25'); igual(T.reforcoCfg().ordens[0].rende, 1.25, 'ela ajusta por comando');
  T.comandoOrdem('ordens faixa 300 700'); igual(T.reforcoCfg().faixa.join('-'), '300-700', 'faixa do ranking por comando');
});

caso('2/12 21h27, decisão dela: compra de revenda, de fora ou ovo (shiny ou comum) que sobe a força do time 10% ou mais fica guardada (sem teto de custo, 2/12 21h47), fora da venda, com um aviso, e ela decide; nada entra no time sozinho fora de ordem. A troca solta antiga (na chegada, na revisão tirando da vitrine, e a pergunta do time travado) saiu do código. Muda as regras de 16/11 (2.8.1, troca com 1%) e de 2.11.10', () => {
  const { T, ficha } = timeDeTeste(), rh = ficha('Rhyperior', 1609, 5, 1.585, 16);
  const s = T.reforcoServe(rh); igual(!!s && s.ganho >= 1.1, true, 'Rhyperior de 300 Gemas serve ao time');
  igual(!!T.reforcoServe(rh), true, '2/12 21h47, ela: sem teto de custo no aviso ("só me avisa e eu tomo a decisão"); a medida não olha o preço');
  igual(T.reforcoServe(ficha('Blissey', 1453, 5, 1.5, 16)), null, 'quem não sobe a força do time segue para a revenda');
  const txt = T.reforcoGuardar(rh, s, 300); contem(txt, 'Não anunciei e não mexi no time', 'a mensagem diz que ficou guardado'); contem(txt, 'Custou 300 Gemas', 'a mensagem diz o custo');
  igual(!!T.est('guardadosPvp', {})[rh.id], true, 'fica marcado para a revisão não anunciar de novo');
  T.comandoOrdem('ordens guardar 90'); igual(T.reforcoCfg().guarda, 0.9, 'ela muda o mínimo por comando'); igual(T.reforcoServe(rh), null, 'com mínimo de 90% o Rhyperior não serve');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  for (const resto of ['melhorTroca', 'orcamentoPvp', 'v3Reforco', 'v3OlharReforco', 'v3Varrer', 'ALVOS_PVP', 'candidato ao time de PvP', 'tanquePvp', 'danoPvp', 'forcaPvpTipo', 'tiposPrioritarios', 'ganhoMinCompra', 'paraPvp: true', 'pvpNaoTrocar', 'ultimaTrocaPvp', 'perguntarTrocaTravada', 'ganhoMinTroca', 'tirarDaVitrine', 'PVP_TROCA_GANHO', 'PVP_TROCA_MUDA_FORMA', "'revisão: saiu da vitrine'", "trocarPvp(melhor"]) igual(fonte.indexOf(resto), -1, 'resto da troca solta (' + resto + ')');
  igual((fonte.match(/trocarPvp\(/g) || []).length, 3, 'o time só é trocado pela ordem de reforço e, desde 22/12 09h21, pelo comando dela "pvp entra #código sai #código" (as duas chamadas e a própria função); nada entra sozinho');
});

caso('3/12 06h18, a tela da principal travou com a ordem de reforço aberta: a medida relia do armazenamento os times do ranking e as partidas a cada anúncio lido. Agora relê no máximo uma vez por minuto, guarda a nota de time já medido e não mede anúncio acima do teto da ordem', () => {
  const { T, ficha } = timeDeTeste(), rh = ficha('Rhyperior', 1609, 5, 1.585, 16);
  const a = T.reforcoServe(rh); igual(!!a, true, 'mede na primeira vez');
  T.salvar('v3Faixas', null);
  const b = T.reforcoServe(rh); igual(!!b && b.ganho === a.ganho, true, 'dentro de um minuto não relê as listas grandes: mesma resposta com o armazenamento vazio');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  contem(fonte, "agora - rivaisCache.lido < 60e3", 'a releitura tem intervalo de um minuto');
  contem(fonte, "(scout && scout.ordem === o.n) || emGemas(r) > o.ate) continue;", 'anúncio acima do teto da ordem não é medido');
  const t0 = Date.now(); for (let i = 0; i < 200; i++) T.reforcoServe(ficha('Rhyperior', 1400 + i, 5, 1.585, 16));
  igual(Date.now() - t0 < 4000, true, '200 medidas em menos de 4 segundos (' + (Date.now() - t0) + ' ms)');
});

caso('3/12 06h43 a 06h56, decisões dela sobre a casa: a fila do XP Share sobe até o Nv 50 quem é para vender e, ao chegar, pergunta se anuncia; com a fila vazia o posto fica com o titular do PvP que mais sobe a força do time; titular nunca entra na fila de venda; a fila de subida antiga (time da caça) saiu do código', () => {
  const { T, fx } = timeDeTeste(), pup = { id: 777001, nome: 'Pupitar', level: 40, nota: 3.7, potencia: 4, stats: { hp: 100 } };
  const conta = (nivel, atual) => ({ e: { casa: { lista: [{ id: 5849, emUso: true, anunciada: false, postos: [atual] }] } }, todos: new Map(fx.time.map((p) => [p.id, p]).concat([[pup.id, Object.assign({}, pup, { level: nivel })]])) });
  contem(T.casaEntrar(pup), 'entrou na fila da casa (1º)', 'entra na fila com a meta 50');
  let d = T.casaDecide(conta(40, null)); igual(d.alvo, pup.id, 'quem está na fila vai para o posto'); igual(d.prontos.length, 0, 'abaixo da meta ninguém é oferecido para venda');
  d = T.casaDecide(conta(50, pup.id)); igual(d.prontos.map((p) => p.id).join(), String(pup.id), 'no Nv 50 sai da fila e vai para a pergunta de anúncio');
  igual(d.porque, 'time', 'com a fila vazia o posto vai para um titular do PvP'); igual(fx.time.some((p) => p.id === d.alvo), true, 'o escolhido é do time');
  igual(T.casaFila().length, 0, 'a fila esvaziou');
  T.salvar('casaFila', [{ id: fx.time[0].id, nome: fx.time[0].nome, meta: 9999 }]);
  d = T.casaDecide(conta(50, pup.id)); igual(d.prontos.length + T.casaFila().length, 0, 'titular do PvP posto na fila é descartado: nunca recebe pergunta de venda');
  igual(T.casaDecide({ e: { casa: { lista: [] } }, todos: new Map() }), null, 'sem casa em uso não faz nada');
  T.salvar('casaFila', []); T.casaEntrar(pup); T.casaSubiu(pup.id, 52);
  d = T.casaDecide(conta(47, pup.id)); igual(d.prontos.length === 1 && d.prontos[0].level === 52, true, '3/12 07h12: o estado da conta dizia Nv 47 com o Pupitar já no 57; o aviso de nível do jogo (levelup) vale mais que o estado atrasado');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  for (const resto of ['filaSubida', 'proximaSubida', 'colocarNoTime']) igual(fonte.indexOf(resto), -1, 'resto da fila antiga (' + resto + ')');
  contem(fonte, "pedirAoJogo({ t: 'xpshare.escolher', casaId: d.posto.casaId, slot: d.posto.slot, pokemonId: d.alvo })", 'o pedido ao jogo é o que ela gravou no clique');
  contem(fonte, "Vagas livres: ' + Math.max(0, VAGAS_MERCADO - ls.length) + ' de ' + VAGAS_MERCADO", '3/12 07h21, print dela: a pergunta da casa tem duas linhas e conta as vagas pelos anúncios lidos na hora (dizia 10 livres com 9 ocupadas)');
  contem(fonte, "Date.now() - casaPedido.em < 100e3) return;", '3/12 07h06: o bot disse que não conseguiu pôr o Pupitar no posto, mas tinha conseguido (três pedidos em segundos); agora espera 100 s entre pedidos antes de contar falha');
});

caso('3/12 07h08, print dela: "anunciar #252189517" de um Pupitar que o bot tinha acabado de anunciar respondeu "O jogo não aceitou: esse pokemon não está mais com você". Agora o comando diz que ele já está anunciado e a que preço', () => {
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  contem(fonte, "já está anunciado, a ' + fmt(ja.preco)", 'o comando anunciar confere os anúncios abertos antes de pedir ao jogo');
});

caso('3/12 08h48, medida da tela travada (seção "Onde o bot gasta tempo"): a correção do modelo travava 12,6 s de uma vez e o painel de metas 5 s a cada 5 min. A correção anda em pedaços e o valor de saída de um pokemon fica guardado por 10 minutos', () => {
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  contem(fonte, "if (i < fila.length) setTimeout(() => pedaco(i), 400); else { v3DriftMemo.m = guardadas; fecha(); }", 'a correção do modelo solta a tela entre os pedaços (em 7/12 o pedaço passou de 150 vendas para 40 previsões novas, e as já feitas ficam guardadas)');
  contem(fonte, "if (m && Date.now() - m.em < 60 * 60e3 && Math.abs((p.level || 0) - m.nv) < 20) return m.v;", 'o valor de saída não é refeito a cada chamada');
});

caso('3/12 09h39, print dela: o Bastiodon shiny comprado a 2.300 pela trilha de shiny caro (modelo 6.003, IA 6.800) recebeu "começar a 3.000" no comando de preço, por outro caminho. Decisão dela (09h44): um número só. No comando de preço, shiny responde pela conta da trilha de compra', () => {
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  contem(fonte, "if (fim) return acabar({ sugerido: u.valor, piso: u.pes > 0 ? u.pes : u.valor, topo: u.valor", '09h47: anunciar sem preço um shiny usa o mesmo número (antes sairia pelos 3.000 do caminho antigo)');
  const { T } = timeDeTeste();
  T.salvar('simShiny', [{ t: Date.now(), ad: 2504547, pid: 138043354, ia: 6800, modelo: 6003, pes: 4500, conf: 'média', giro: 'gira', coef: 1 }, { t: Date.now(), ad: 2437687, pid: 226693355, ia: 9000, modelo: 7208, pes: 6500, conf: 'média' }]);
  T.salvar('censoEspecies', { t: Date.now(), lidos: 100, total: 100, e: { Lucario: 7 } });
  { const l = T.precoShiny({ id: 226693355, nome: 'Lucario', shiny: true, level: 2195, nota: 5.817, quality: 1.101, potencia: 1 }); /* 6/12 19h54, decisão dela: o coeficiente do giro vale também no preço de anúncio; o registro antigo da simulação (sem coeficiente) é corrigido na leitura */
    igual(l.valor, 3027, 'Lucario shiny (espécie lenta, registro de antes da 2.91.0): 7.208 vezes 0,6 do giro e vezes 0,7 do coeficiente de mercado (14/12, decisão dela; até 13/12 este caso esperava 4.325)'); igual(l.pes, 2730, 'pessimista do Lucario: 6.500 vezes 0,6 e vezes 0,7 (14/12)'); }
  const u = T.precoShiny({ id: 138043354, nome: 'Bastiodon', shiny: true, level: 2545, nota: 5.854, quality: 1.03, potencia: 3 });
  igual(u.valor, 6003, '09h50, função única de preço de shiny: vale o menor entre a IA (6.800) e o modelo (6.003)'); igual(u.pes, 4500, 'o pessimista é o da IA');
  for (const uso of ['const u = precoShiny(f, r.id);', 'const u = precoShiny(f);', "const av = p.shiny && origem === 'compra' ? precoShiny(p) : null;", "{ pes: reg.pes, b: { justo: ref }, co: ref, pi: reg.pes }"]) contem(fonte, uso, 'reforço, comando de preço, anunciar, pergunta do shiny que chega e sinal das extras usam o mesmo número');
  const extra = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-extra.user.js'), 'utf8');
  igual(extra.indexOf('Serve ao PvP'), -1, '09h50, decisão dela: a parte do PvP é só da principal; compra de extra é revenda e anuncia sozinha');
  contem(extra, "|| info.item || shinyDoSinal(linha) ||", '3/12 12h13, decisão dela (desfaz a leitura das 09h50): shiny comprado avisa com o valor e ela dá o ok no botão para anunciar, na principal e nas extras');
  contem(extra, "'✅ Anunciar a ' + fmt(preco)", 'o botão de anunciar o shiny segue na mensagem da extra');
});

caso('3/12 09h53, pedido dela: anúncio de extra que chega ao piso pergunta com botão se baixa mais um degrau; ela não precisa escrever "mudar #código PREÇO" (18/12 11h24, decisão dela: a pergunta saiu e o anúncio baixa sozinho no piso; o preço novo continua virando o piso)', () => {
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  igual(fonte.indexOf('Para baixar mais: "'), -1, 'a mensagem que pedia o comando saiu');
  igual(fonte.indexOf("rotulos: ['✅ Baixar', '❌ Manter']"), -1, 'a pergunta do piso com botão saiu em 18/12');
  contem(fonte, "x.cortePisoEm = agora; x.sbPisoDela = np;", 'cada descida no piso vira o piso novo, sem pergunta');
});

caso('3/12 13h24, pedido dela: shiny anunciado bem abaixo do que o Fragmento de Ovo Shiny paga é comprado para o altar, com folga grande porque o fragmento está caindo (700 em 02/12, 598 em 03/12). O Silcoon shiny a 200 de 03/12 01h21, que a trilha recusou, entra; o Infernape a 390 não', () => {
  const comFragmento = () => { const { T } = principal(6000); for (const u of [700, 700, 674]) T.precoItemDia(Date.now() - 24 * 3600e3, 'Shiny Egg Fragment', u); for (const u of [599, 598, 598]) T.precoItemDia(Date.now(), 'Shiny Egg Fragment', u); return T; };
  let T = comFragmento(); const ts = T.sacrificioTeto();
  igual(ts.frag, 598, 'vale a menor mediana dos dois últimos dias'); igual(ts.rende, 508, 'o fragmento paga 15% de taxa'); igual(ts.teto, 254, 'o teto é metade do que ele rende');
  T.sacrificioOlhar(anuncio(31, 'Silcoon', 703, 200, true), 200); igual(T.lances.size, 1, 'Silcoon shiny a 200: lance'); igual([...T.lances.values()][0].via, 'shiny para sacrifício', 'a via aparece no registro');
  T = comFragmento(); T.sacrificioOlhar(anuncio(32, 'Infernape', 583, 390, true), 390); igual(T.lances.size, 0, 'Infernape shiny a 390: acima do teto, sem lance');
  T = comFragmento(); T.sacrificioOlhar(anuncio(33, 'Mewtwo', 100, 100, true), 100); igual(T.lances.size, 0, 'lendário o altar não aceita');
  igual([...T.lances.values()].length, 0, 'conferência'); T = comFragmento(); T.sacrificioOlhar(anuncio(34, 'Silcoon', 703, 200, true), 200); igual(T.lances.size, 1, '3/12 13h33, decisão dela: saiu o limite de 3 comprados'); igual(T.classeExtras(anuncio(35, 'Silcoon', 703, 200, true), 'shiny para sacrifício', true, null), 'shiny', '13h33, decisão dela: as extras entram no sorteio; o lance vai marcado como guardado para a trava de lucro da revenda não cancelar na hora (2.79.0 cancelaria)');
  T = principal(6000).T; igual(T.sacrificioTeto(), null, 'sem venda do fragmento em dois dias a porta fica parada');
});
caso('3/12 13h33, pedido dela para o teste da casa (P5 Nv 100 para upar e revender): a vigia por nome aceita potência e IV mínimo, para não comprar um P1 ou um de IV baixo', () => {
  const { T, guardado } = principal(6000); T.comandoVigiar('vigiar charizard 100 p5 iv 110 ate 50');
  const v = guardado.get('vigiaManual')['charizard|100']; igual(v.pot, 5, 'guarda a potência pedida'); igual(v.ivMin, 110, 'guarda o IV mínimo');
  T.olharVigiaManual(anuncio(41, 'Charizard', 100, 30, false)); igual(T.lances.size, 0, 'P1 de IV 100 a 30: não compra');
  T.olharVigiaManual(anuncio(42, 'Charizard', 100, 30, false, { ficha: { id: 900042, nome: 'Charizard', level: 100, shiny: false, quality: 1.2, potencia: 5, ivTotal: 95, nota: 4 } })); igual(T.lances.size, 0, 'P5 de IV 95: não compra');
  T.olharVigiaManual(anuncio(43, 'Charizard', 100, 30, false, { ficha: { id: 900043, nome: 'Charizard', level: 100, shiny: false, quality: 1.2, potencia: 5, ivTotal: 118, nota: 4 } })); igual(T.lances.size, 1, 'P5 de IV 118 a 30: lance');
});
caso('3/12 13h51, decisão dela: a vigia só sai da lista quando a compra acontece; lance que perde o sorteio deixa a vigia de pé, e ela dá um lance por vez', () => {
  const { T, guardado } = principal(6000); T.comandoVigiar('vigiar charizard 100 p5 iv 110 ate 50');
  const p5 = (n, iv) => anuncio(n, 'Charizard', 100, 30, false, { ficha: { id: 900000 + n, nome: 'Charizard', level: 100, shiny: false, quality: 1.2, potencia: 5, ivTotal: iv, nota: 4 } });
  T.olharVigiaManual(p5(51, 118)); igual(T.lances.size, 1, 'primeiro que serve: lance'); igual(!!guardado.get('vigiaManual')['charizard|100'], true, 'a vigia continua na lista depois do lance');
  T.olharVigiaManual(p5(52, 120)); igual(T.lances.size, 1, 'com um lance em andamento, não dá outro');
  T.vigiaComprou([...T.lances.values()][0]); igual(guardado.get('vigiaManual')['charizard|100'], undefined, 'compra confirmada: sai da lista');
});
caso('3/12 13h51, pedido dela: "anunciar fragmento TIPO" propõe o preço um pouco abaixo do mais barato anunciado; anúncio muito abaixo da mediana do dia é erro de digitação e não puxa o preço', () => {
  const { T } = principal(6000); for (const u of [599, 598, 598]) T.precoItemDia(Date.now(), 'Shiny Egg Fragment', u);
  igual(T.precoFragmento(70017, 'Shiny Egg Fragment').preco, 598, 'sem anúncio lido: a mediana de hoje');
  T.recebeuResumoItens({ medias: {}, resumo: { 70017: { minOrb: 620 } } }); igual(T.precoFragmento(70017, 'Shiny Egg Fragment').preco, 614, 'mais barato a 620: anuncia a 614 (1% abaixo)');
  T.recebeuResumoItens({ medias: {}, resumo: { 70017: { minOrb: 10 } } }); igual(T.precoFragmento(70017, 'Shiny Egg Fragment').preco, 598, 'alguém anunciou a 10 por engano: vale a mediana, não 9');
  igual(T.precoFragmento(70011, 'Key Fragment'), null, 'sem venda nos dois dias não inventa preço');
});
caso('3/12 19h57, Vortek77 vendeu o Larvitar Nv 51 (captura dela) por 284 e a mensagem veio sem custo nem lucro: na venda o pokemon já saiu da conta, então a origem vem da ficha do anúncio', () => {
  const { X, avisos } = extra(1526), agora = Date.now(); X.S.nick = 'Vortek77'; X.S.pk = new Map(); X.S.pkEm = agora;
  X.M.sumidos = [{ pid: 232902037, nome: 'Larvitar Nv 51 (P4, Q 1,8, nota 3,624)', preco: 284, moeda: 'orb', caughtBy: 'vortek77', em: agora - 12 * 60e3, venceu: false }];
  X.vendasDaConta([{ id: 2, pokemonId: 232902037, bruto: 284, moeda: 'orb', em: agora - 60e3 }]);
  igual(avisos.filter((a) => /vendeu Larvitar Nv 51.*por 284 Gemas\. Captura desta conta, sem custo\./.test(a.texto || a)).length, 1, 'venda de captura diz que é captura, sem custo');
});
caso('3/12 12h13, pedido dela com o Druddigon (espécie nova, preço caindo, três compras a 500 só com contas dela no sorteio): cautela por espécie, a compra automática só sai até uma parte da revenda esperada, por alguns dias', () => {
  const { T } = timeDeTeste();
  T.comandoCautela('cautela druddigon 50 7');
  const c = T.cautelaDe({ nome: 'Druddigon' }); igual(!!c && c.pct === 50, true, 'a cautela fica ligada para a espécie'); igual(T.cautelaDe({ nome: 'Golem' }), null, 'as outras espécies seguem a regra normal');
  T.comandoCautela('cautela tirar druddigon'); igual(T.cautelaDe({ nome: 'Druddigon' }), null, 'ela tira por comando');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  contem(fonte, "return sd > 0 && cg <= sd * ct.pct / 100 ? null : { pct: ct.pct, sd };", 'com cautela, o lance só é marcado se o preço couber no percentual da revenda esperada (Druddigon: 500 contra 855 × 50% = 427, recusa); 7/12: a mesma conta passou para uma função só, usada pelo lance e pelo aviso às extras');
});

caso('ordem de reforço, preço e tetos (decisões dela de 1/12 17h10 e 2/12 05h59): até 5% acima do justo; sem valor justo não compra; time até 3.500 compra, até 3.700 só perguntando, acima não', () => {
  const { T, ficha } = timeDeTeste(), o = ordemT('atirador', 'chandelure'), c = T.reforcoCfg(), f = ficha('Numel', 2279, 1, 1.3, 16, true), m = T.reforcoMede(o, f);
  igual(c.tolerancia, 0.05, 'tolerância'); igual(c.tetoTime, 3500, 'teto do time'); igual(c.tetoEsticado, 3700, 'teto esticado');
  const an = (preco) => ({ id: 1, moeda: 'orb', preco, tipo: 'pokemon', ficha: f }), d = (preco, justo, ate) => T.reforcoDecide(Object.assign({}, c, { reserva: -1e9 }), Object.assign({}, o, { ate: ate || 5000 }), an(preco), m, { justo, base: 'teste' });
  igual(d(1040, 1000).ok, true, '4% acima do justo passa');
  igual(d(1060, 1000).negociar, true, '6% acima do justo não compra e avisa para negociar');
  igual(!!d(900, 0).nao, true, 'sem valor justo não compra');
  igual(!!d(1400, 2000, 1300).nao, true, 'acima do teto da ordem não compra');
  igual(d(1400, 2000, 1400).ok, true, '2/12: a 1.400 com ordem até 1.400 passa (o teto escondido de 25% do saldo saiu)');
  igual(!!d(3600, 4000).push, true, 'time entre 3.500 e 3.700: só perguntando');
  igual(!!d(3800, 4000).nao, true, 'time acima de 3.700: não compra');
});

caso('2/12 14h36, reclamação dela (dez mensagens longas de "não comprei" no Telegram com o push perdido no meio): das ordens de reforço só chega a recomendação de compra, com o Poder de luta; o que não é para comprar fica só no relatório, e a lista longa só no "ordem N opcoes"', () => {
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  igual(fonte.indexOf('Dá para negociar com o vendedor'), -1, 'aviso de "não comprei, dá para negociar" no Telegram');
  contem(fonte, "'🥊 Recomendo para o lugar do ' + m.sai.nome", 'a mensagem é uma recomendação');
  contem(fonte, "' Gemas: Poder de luta ' + reforcoMil(m.poder) + ' (o ' + m.sai.nome + ' tem ' + reforcoMil(m.poderSai) + ')", 'mostra o Poder de luta (o do tabuleiro do PvP) contra o de quem sai');
  igual(fonte.indexOf('Math.round(f.poder)'), -1, '2/12 17h: o "poder" da ficha do anúncio (quase só o nível) saiu das mensagens das ordens');
  contem(fonte, "Para ver a lista: \"ordem ' + o.n + ' opcoes\".", 'ao criar a ordem não vem a lista longa');
});

caso('2/12 17h, decisão dela (reforço se mede pelo Poder de luta, o número do tabuleiro do PvP): a conta das ordens dá o Poder do jogo para o time real de 1/12, o Z-Move triplica, quem ainda evolui não tem golpe de 600, e a lista sai pelo ganho de luta por Gema', () => {
  const { T, fx, ficha } = timeDeTeste(), por = (nome) => fx.time.find((p) => p.nome === nome), perto = (v, alvo, txt) => igual(Math.abs(v / alvo - 1) < 0.01, true, txt + ' (deu ' + Math.round(v) + ', esperado perto de ' + alvo + ')');
  perto(T.medirLuta(por('Tyranitar')).poder, 91700, 'Tyranitar Nv 1876 P5'); perto(T.medirLuta(por('Slaking')).poder, 146100, 'Slaking Nv 2358 P3');
  perto(T.medirLuta(por('Roserade')).poder, 58700, 'Roserade Nv 1534 P4'); perto(T.medirLuta(por('Chandelure')).poder, 60500, 'Chandelure Nv 1988 P3');
  const g = ficha('Glaceon', 2064, 5, 1.096, 16), semZ = T.medirLuta(g), comZ = T.medirLuta(Object.assign({}, g, { tmElemental: 'ICE' }));
  perto(comZ.poder / semZ.poder, 3, 'Z-Move no Poder'); perto(comZ.dano / semZ.dano, 3, 'Z-Move no dano');
  const m = T.reforcoMede(ordemT('atirador', 'chandelure'), ficha('Numel', 2279, 1, 1.3, 16, true));
  perto(m.poderSai, 60500, 'Poder de quem sai');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  contem(fonte, "A = sc.achados.slice().sort((a, b) => b.m.rende - a.m.rende)", '2/12 19h08: a lista ordena pelo que mais sobe a força do time por Gema');
  contem(fonte, "return e && e.evo ? GOLPE_SEM_600 : FORCA_GOLPE", 'quem ainda evolui não conta golpe de 600');
});

caso('2/12 16h30, pedido dela ("é pra você fazer tudo, me diga qual comprar"): a leitura do Mercado a pedido do Claude só lê e grava as fichas; não manda nada no Telegram, não compra e não começa por cima de outra varredura', () => {
  const { T } = timeDeTeste(), fonte0 = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  igual(T.mercadoLer({}), false, 'sem preço máximo não lê');
  igual(T.mercadoLer({ max: 1350, min: 300 }), true, 'começa a leitura');
  contem(fonte0, "if (scout) { relatorio.push([Date.now(), 'leitura do Mercado para o PvP', 'não comecei: há outra varredura rodando'])", 'não começa por cima de outra varredura');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  const trecho = fonte.slice(fonte.indexOf('function mercadoLer('), fonte.indexOf('function scoutPedir('));
  for (const x of ['enviar(', 'propor(', 'agendarLance(', 'pedirCompraAnuncio(']) igual(trecho.indexOf(x), -1, 'a leitura não chama ' + x);
  contem(fonte, "if (scout.leitura) { scout.leitura.linhas.push(mercadoLinha(r)); return; }", 'na leitura o anúncio só é anotado, sem passar por ordem nenhuma');
  contem(fonte, "if (sc.leitura) return mercadoGravar(sc, motivo);", 'no fim grava o arquivo e não recomenda nem compra');
});

caso('2/12 19h56, pedido dela (uma compra só por ordem, sem risco de comprar dois): lance pago cujo pokemon ainda não apareceu na conta encerra a ordem; lance que não foi pago solta a ordem, que continua aberta', () => {
  const { T } = timeDeTeste(), velho = Date.now() - 16 * 60e3, base = { funcao: 'atirador', vaga: 'chandelure', ate: 1200, rende: 1.1, especies: [], fora: [], modo: 'auto' };
  T.salvar('ordensReforco', { seq: 2, ordens: [
    Object.assign({ n: 1 }, base, { lance: { id: 11, pid: 999001, nome: 'Teste Nv 1', em: velho, sai: 1, preco: 900, saldo: 5000 } }),
    Object.assign({ n: 2 }, base, { vaga: 'garchomp', lance: { id: 12, pid: 999002, nome: 'Teste Nv 2', em: velho, sai: 1, preco: 900, saldo: 0 } }) ] });
  T.reforcoConferir();
  const os = T.reforcoCfg().ordens;
  igual(os.length, 1, 'a ordem com o saldo 900 abaixo do que havia no lance se encerrou'); igual(os[0].n, 2, 'a outra continua'); igual(os[0].lance, undefined, 'e ficou sem lance, livre para o próximo');
});

caso('2/12 20h49, pedido dela: o preço dos itens fica guardado por dia (fragmentos, Boss Token, casas e bicicletas pelo tipo, sem o número), para acompanhar se está caindo', () => {
  const { T } = timeDeTeste(), t = new Date(2026, 11, 2, 15, 0).getTime();
  T.precoItemDia(t, 'Common House #000356', 880); T.precoItemDia(t, 'Common House #005675', 900); T.precoItemDia(t, 'Common House #005674', 899);
  T.precoItemDia(t, 'Key Fragment', 185); T.precoItemDia(t + 86400e3, 'Key Fragment', 170); T.precoItemDia(t, 'Key Fragment', 0);
  const txt = T.precosItensTexto();
  contem(txt, 'Common House: 02/12 899 [880 a 900] 3', 'casas comuns juntas pelo tipo, com mediana, menor, maior e número de vendas');
  contem(txt, 'Key Fragment: 02/12 185 [185 a 185] 1; 03/12 170 [170 a 170] 1', 'uma entrada por dia; preço zero não entra');
});

caso('ordem de reforço: duas ordens ao mesmo tempo (um tanque e um atirador), criadas por comando; a mesma vaga não aceita duas', () => {
  const { T } = timeDeTeste();
  igual(T.comandoOrdem('ordem atirador chandelure 1300'), true, 'cria a de atirador'); igual(T.comandoOrdem('ordem tanque garchomp 900'), true, 'cria a de tanque');
  T.comandoOrdem('ordem tanque garchomp 800');
  const os = T.reforcoCfg().ordens; igual(os.length, 2, 'ordens abertas'); igual(os.map((x) => x.modo).join(','), 'push,push', '2/12 14h36, ela: a ordem nasce perguntando antes de comprar'); igual(os.map((x) => x.funcao + ' ' + x.vaga + ' ' + x.ate).join('; '), 'atirador chandelure 1300; tanque garchomp 900', 'as duas ordens');
  T.comandoOrdem('ordem 1 ate 1200'); T.comandoOrdem('ordem 2 modo push'); T.comandoOrdem('ordem 2 especies rhyperior, steelix');
  const o2 = T.reforcoCfg().ordens; igual(o2[0].ate, 1200, 'ajuste do teto'); igual(o2[1].modo, 'push', 'modo push'); igual(o2[1].especies.join(','), 'rhyperior,steelix', 'espécies');
  T.comandoOrdem('ordem 1 cancelar'); igual(T.reforcoCfg().ordens.length, 1, 'cancelar tira só a ordem pedida');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  igual(fonte.indexOf('orcamentoPvp'), -1, 'o orçamento antigo de PvP saiu do código (2/12 21h47) e não cancela lance de ordem');
  contem(fonte, "if (origem === 'ordem de reforço') return relatarMsg(rel, ok ? 'É o reforço da ordem de '", 'quem sai do time fica guardado, sem anunciar');
  for (const resto of ['coachCfg', 'coachRegra', 'olharAlvoCoach', 'comandoCoach', 'comandoScout', 'coachAlvo', 'coachForca']) igual(fonte.indexOf(resto), -1, 'resto do Coach no monitor (' + resto + ')');
});

caso('1/12 21h13, print dela (Lucario shiny #226693355 a 3.600): o botão de anunciar do shiny recém-comprado não responde "Não achei"; espera a conta ser relida e anuncia. E a mensagem de compra diz o sorteio também quando só ela entrou (1/1)', () => {
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  contem(fonte, "setTimeout(() => comandoAnunciar(b, direto, vez + 1), 30e3)", 'o anunciar de comprado há pouco tenta de novo até ele aparecer na conta');
  contem(fonte, "(totS >= 1 ? ' (sorteio '", 'sorteio com um participante também aparece na mensagem de compra');
});

caso('1/12 16h50, pedido dela (limpar o que é regra antiga de PvP): a vigia antiga do PvP, o registro "candidato ao PvP", a regra aposentada com o orçamento de 750 e as três sementes de uma vez só não existem mais no monitor', () => {
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  for (const resto of ['pvpRegra', 'textoPvpMes', 'PVPM_ORCAMENTO', 'PVPJ_', 'PVPV_', 'vigiaPvp', 'textoVigia', 'vigiaVendeu', 'anotarCandidatoPvp', 'ganhoMinReforco', 'vigiaSemente21121', 'coachSemente21414', 'v3GarchTroca1', 'aposentada']) {
    igual(fonte.indexOf(resto), -1, 'resto de regra antiga de PvP no monitor (' + resto + ')');
  }
  contem(fonte, "return comandoVigiar('vigiar');", 'o comando "vigia" mostra a vigia manual, a única que existe');
});

caso('1/12 16h50: numa instalação limpa (o Lenovo, se perder os dados do Tampermonkey) o reforço nasce sem nenhuma ordem aberta (2/12: o Coach virou ordens de reforço)', () => {
  const { T } = carregar(path.join(RAIZ, 'pokeidle-monitor.user.js'), {});
  igual(T.est('ordensReforco', null), null, 'nenhuma ordem de reforço é criada sozinha'); igual(T.reforcoCfg().ordens.length, 0, 'sem ordens abertas');
});

caso('1/12 15h26, decisão dela: anúncio vencido de extra volta ao Mercado só pelo caminho da principal (um degrau abaixo); a conta não recoloca sozinha e avisa se ele ficar parado (caso do Gengar Nv 508 da Vortek77)', () => {
  const { X, avisos, pedidos } = extra(1701), agora = Date.now();
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-extra.user.js'), 'utf8');
  igual(/M\.reanuncio|volta sozinho ao Mercado, pelo último preço/.test(fonte), false, 'o reanúncio próprio da extra (1.53) ainda está no código');
  X.M.sumidos = [{ pid: 78723357, nome: 'Gengar Nv 508 (P2, Q 1,778, nota 3,752)', preco: 23, moeda: 'orb', em: agora - 60e3, venceu: true }];
  X.S.pk = new Map([[78723357, { id: 78723357 }]]); X.S.pkEm = agora; X.S.meus = []; X.S.meusEm = agora - 90e3;
  const antes = pedidos.length;
  X.conferirSumidos();
  igual(pedidos.slice(antes).filter((p) => /market\.criar/.test(JSON.stringify(p))).length, 0, 'anúncios criados pela própria extra');
  X.vencidosParados();
  igual(avisos.length, 0, 'aviso antes dos 10 minutos');
  X.M.vencidos[0].em = agora - 11 * 60e3; X.vencidosParados();
  igual(avisos.length, 1, 'aviso depois de 10 minutos parado');
  contem(avisos[0].texto, 'o anúncio de Gengar Nv 508 (P2, Q 1,778, nota 3,752) (#78723357) venceu a 23 Gemas e ele continua fora do Mercado', 'texto do aviso');
  X.vencidosParados();
  igual(avisos.length, 1, 'o aviso sai uma vez só');
});

/* ---------- estoque de item para uso dela (token do boss de 20/11; fragmento de chave de 1/12) ---------- */
caso('1/12 06h45, decisão dela: o teto do fragmento de chave anda com o Mercado (um desconto sobre o menor entre a média e os anúncios mais baratos); o do token do boss continua fixo em 4', () => {
  const { T } = principal(1156), chave = { desconto: 0.1 };
  igual(T.tetoDoEstoque({ fixo: 6 }, 7, [5, 6]), 6, 'teto do token do boss (19/12: ela subiu de 4 para 6, para a Torre)');
  igual(T.tetoDoEstoque(chave, 134, [149, 150, 155]), 120, 'teto com média 134 e anúncios a partir de 149');
  igual(T.tetoDoEstoque(chave, 134, [110, 112, 115, 118, 120, 149]), 103, 'teto com o Mercado caindo (anúncios típicos a 115)');
  igual(T.tetoDoEstoque(chave, 134, [180, 185, 190]), 120, 'teto com o Mercado subindo (a média segura)');
  igual(T.tetoDoEstoque(chave, 134, [95, 149, 150, 152, 155]), 120, 'teto com outro anúncio queimando ao lado (não derruba a referência)');
  igual(T.tetoDoEstoque({ desconto: 0.22 }, 182, [179, 180, 180, 181, 185]), 140, 'teto com os números do jogo de 1/12 06h20 (média 182, mais barato 179)');
  igual(T.tetoDoEstoque(chave, 0, []), 0, 'teto sem média nem anúncio');
});
caso('1/12 07h21, ela pediu teto perto de 140 com o fragmento a 179 (desconto de 22%): com média 134 entra no de 90 e no de 100, não entra no de 130 nem no de 149, e para em 2 por dia', () => {
  const { T } = principal(1156);
  T.entrada(JSON.stringify({ t: 'estado', items: { 70011: 1 } }));
  T.itemRefs[70011] = { ref: 120, orb: 134, quando: Date.now() };
  const linha = (id, preco) => ({ id, estado: 'aberto', moeda: 'orb', preco, qtd: 1, vendedor: 'alguem' + id, compravelEm: 0 });
  T.estoqueNaLista({ itemId: 70011, linhas: [linha(1, 149), linha(2, 130), linha(3, 152), linha(4, 155), linha(5, 150)] });
  igual(T.lances.size, 0, 'lances com o mais barato a 130');
  T.estoqueNaLista({ itemId: 70011, linhas: [linha(1, 149), linha(6, 90), linha(7, 100), linha(8, 103), linha(3, 152), linha(4, 155), linha(5, 150)] });
  igual(T.lances.size, 2, 'lances com promoções a 90, 100 e 103 (limite de 2 por dia)');
  igual([...T.lances.values()].map((L) => L.via + ' ' + L.r.preco).join(', '), 'estoque de chave 90, estoque de chave 100', 'quais lances');
  contem(T.textoEstoques(), 'Key Fragment: 1 de 10, a até 22% abaixo', 'linha do relatório');
  contem(T.textoEstoques(), 'Bronze Boss Token: 0 de 6, a até 6 Gemas (a 4 ou menos, até ter 20); compradas em 48 h: 0', 'linha do token no relatório (regra de 19/12)');
});

/* ---------- versão nova entra sozinha (30/11, pedido dela para a viagem) ---------- */
caso('monitor: versão publicada mais nova que a que roda faz recarregar a página, no máximo uma vez por hora; versão igual não faz nada', () => {
  const relogio = { t: 1.7e12 }; let recargas = 0; const esperas = [];
  const c = carregar(path.join(RAIZ, 'pokeidle-monitor.user.js'), { tela: { '#tr-gemas': '857', '#tr-gold': '10000000', '#tr-nick': 'biafontenelle' }, guardado: { tgChat: '1' },
    antes: (j) => { j.Date = class extends Date { static now() { return relogio.t; } }; j.GM_info = { script: { version: '2.36.0' } }; j.location.reload = () => { recargas++; }; j.setTimeout = (fn, ms) => { esperas.push([fn, ms]); return 0; }; } });
  const conferir = (publicada) => { c.T.versaoConferir(); const p = c.pedidos.filter((x) => /versoes\.json/.test(x.url)).pop(); p.onload({ status: 200, responseText: JSON.stringify({ monitor: publicada }) }); relogio.t += 5000; const bomba = esperas.splice(0).pop(); if (bomba) bomba[0](); }; /* o monitor tem fila própria de temporizadores: anda 5 s e toca a fila */
  conferir('2.36.0'); igual(recargas, 0, 'recargas com a mesma versão');
  conferir('2.35.9'); igual(recargas, 0, 'recargas com versão publicada mais velha');
  conferir('2.37.0'); igual(recargas, 1, 'recarga com versão nova');
  relogio.t += 20 * 60e3; conferir('2.37.0'); igual(recargas, 1, 'segunda recarga antes de uma hora');
  relogio.t += 45 * 60e3; conferir('2.37.0'); igual(recargas, 2, 'recarga depois de uma hora');
  igual(c.T.versaoMaior('2.10.0', '2.9.9'), true, 'comparação de versões por número');
});

/* ---------- anúncio vencido de uma extra (30/11 17h12, Lucario Nv 838 da CoxinhaFria, #104604376) ---------- */
caso('30/11 17h27, pedido de anunciar de novo que se perdeu: é repetido até 3 vezes e depois vira um aviso com o comando, em vez de o plano sumir calado', () => {
  const relogio = { t: 1.7e12 };
  const c = carregar(path.join(RAIZ, 'pokeidle-monitor.user.js'), { tela: { '#tr-gemas': '857', '#tr-gold': '10000000', '#tr-nick': 'biafontenelle' }, guardado: { tgChat: '1' }, antes: (j) => { j.Date = class extends Date { static now() { return relogio.t; } }; } });
  const T = c.T, comandos = () => (c.guardado.get('quadroExtras') || { sinais: [] }).sinais.filter((s) => s.k === 'cmd' && s.a === 'anunciar' && s.pid === 104604376);
  const avisos = () => c.pedidos.filter((p) => /sendMessage/.test(p.url)).map((p) => JSON.parse(p.data).text).filter((t) => /parado na Coleção/.test(t));
  T.planosExtras[104604376] = { nick: 'CoxinhaFria', pid: 104604376, nome: 'Lucario Nv 838', f: null, pl: null, criado: relogio.t, inicio: relogio.t, ultimaMudanca: relogio.t, ultimoPreco: 56, pedido: { p: 56, em: relogio.t, criar: true }, fixo: false, expira: 0, relistes: 1 };
  const leitura = (comAnuncio) => T.cuidarAnunciosExtras('CoxinhaFria', { em: relogio.t, meusEm: relogio.t, pk: comAnuncio ? [] : [{ id: 104604376, nome: 'Lucario', level: 838 }], an: comAnuncio ? [{ id: 9, pid: 104604376, preco: 56 }] : [] });
  relogio.t += 5 * 60e3; leitura(false); igual(comandos().length, 0, 'pedidos repetidos antes de 10 minutos'); if (!T.planosExtras[104604376]) throw new Error('o plano foi apagado antes da hora');
  for (let i = 1; i <= 3; i++) { relogio.t += 16 * 60e3; leitura(false); igual(comandos().length, Math.min(i, 6), 'pedidos repetidos na leitura ' + i); }
  igual(avisos().length, 0, 'aviso antes de esgotar as repetições');
  relogio.t += 16 * 60e3; leitura(false);
  igual(avisos().length, 1, 'aviso depois de 4 pedidos'); contem(avisos()[0], 'coxinha anunciar #104604376 56', 'comando no aviso');
});

/* ---------- avisos da principal para as extras (30/11: 16h08 a 17h15 e 17h20 a 18h40 sem aviso nenhum) ---------- */
const ponte = (relogio, comChave) => {
  const ouvintes = [];
  const c = carregar(path.join(RAIZ, 'pokeidle-extra-ponte.user.js'), { guardado: Object.assign({ tgToken: 'tokendeteste', tgChat: '1' }, comChave ? { ghChave: 'chavedeteste' } : {}),
    antes: (j) => { j.Date = class extends Date { static now() { return relogio.t; } }; j.addEventListener = (tipo, fn) => { if (tipo === 'message') ouvintes.push(fn); }; } });
  const pulso = () => { for (const fn of ouvintes) fn({ origin: 'https://pokeidle.io', data: { pokeidleExtraPulso: { conta: 'CoxinhaFria' } } }); };
  const pedido = (pedaco) => { const i = c.pedidos.findIndex((p) => p.url.indexOf(pedaco) >= 0); if (i < 0) throw new Error('a ponte não fez pedido a ' + pedaco); return c.pedidos.splice(i, 1)[0]; };
  const mensagens = () => c.pedidos.filter((p) => /sendMessage/.test(p.url)).map((p) => JSON.parse(p.data).text);
  return { c, pulso, pedido, mensagens };
};
const QUADRO_TESTE = JSON.stringify({ v: 1, s: [{ n: 2131, q: 1e12, k: 'pulso' }] });
const semFixada = JSON.stringify({ ok: true, result: { id: 1, type: 'private' } });
caso('30/11 17h20, o Telegram não devolve a mensagem fixada: a extra recebe o aviso pelo arquivo do GitHub, sem falha', () => {
  const relogio = { t: 1e12 }, P = ponte(relogio, true);
  P.pulso();
  P.pedido('api.github.com').onload({ status: 200, responseText: QUADRO_TESTE, responseHeaders: 'etag: "abc"\r\n' });
  igual(P.c.guardado.get('ultimoN'), 2131, 'último aviso recebido');
  igual(P.c.pedidos.filter((p) => /getChat/.test(p.url)).length, 0, 'pedidos ao Telegram quando o GitHub respondeu');
  relogio.t += 6000; P.pulso();
  const segundo = P.pedido('api.github.com');
  igual(segundo.headers['If-None-Match'], '"abc"', 'leitura seguinte condicional');
  segundo.onload({ status: 304, responseText: '', responseHeaders: '' });
  igual(P.mensagens().length, 0, 'mensagens no Telegram');
});
caso('30/11, GitHub fora e mensagem fixada presente: a extra recebe pela mensagem fixada', () => {
  const relogio = { t: 1e12 }, P = ponte(relogio, true);
  P.pulso();
  P.pedido('api.github.com').onload({ status: 500, responseText: '', responseHeaders: '' });
  P.pedido('getChat').onload({ status: 200, responseText: JSON.stringify({ ok: true, result: { pinned_message: { text: 'Quadro\n' + QUADRO_TESTE } } }) });
  igual(P.c.guardado.get('ultimoN'), 2131, 'último aviso recebido');
});
caso('30/11, nenhum dos dois caminhos responde: a extra avisa aos 5 minutos, uma vez só, e avisa quando volta', () => {
  const relogio = { t: 1e12 }, P = ponte(relogio, true);
  const rodada = (ok) => { P.pulso(); const g = P.pedido('api.github.com'); if (ok) return g.onload({ status: 200, responseText: QUADRO_TESTE, responseHeaders: '' }); g.onload({ status: 404, responseText: '', responseHeaders: '' }); P.pedido('getChat').onload({ status: 200, responseText: semFixada }); };
  rodada(false); igual(P.mensagens().length, 0, 'aviso antes dos 5 minutos');
  relogio.t += 4 * 60e3; rodada(false); igual(P.mensagens().length, 0, 'aviso aos 4 minutos');
  relogio.t += 61e3; rodada(false);
  igual(P.mensagens().length, 1, 'aviso aos 5 minutos'); contem(P.mensagens()[0], 'CoxinhaFria: sem receber os avisos da principal há 5 min', 'texto do aviso'); contem(P.mensagens()[0], 'o Telegram não devolveu a mensagem fixada', 'motivo no aviso');
  relogio.t += 10 * 60e3; rodada(false); igual(P.mensagens().length, 1, 'aviso repetido');
  relogio.t += 6000; rodada(true);
  igual(P.mensagens().length, 2, 'aviso de volta'); contem(P.mensagens()[1], 'voltei a receber os avisos da principal', 'texto da volta');
});
caso('30/11 16h15, pedido de fixar feito com o quadro ocupado ("exportar tudo"): não se perde, e o aviso vai também para o arquivo do GitHub', () => {
  const c = principal(1000, { ghChave: 'chavedeteste', tgChat: '1', quadroExtras: { id: 77, n: 2123, sinais: [] } });
  const tg = (metodo) => c.pedidos.filter((p) => p.url.indexOf('/' + metodo) >= 0);
  c.T.quadroPublicar({ k: 'pulso' });
  c.T.quadroPublicar({ k: 'relatorio' }, true);
  igual(tg('editMessageText').length, 1, 'edições com o quadro ocupado');
  tg('editMessageText')[0].onload({ status: 200, responseText: JSON.stringify({ ok: true, result: { message_id: 77 } }) });
  igual(tg('editMessageText').length, 2, 'segunda edição');
  tg('editMessageText')[1].onload({ status: 200, responseText: JSON.stringify({ ok: true, result: { message_id: 77 } }) });
  igual(tg('pinChatMessage').length, 1, 'pedido de fixar depois da fila');
  const gh = c.pedidos.filter((p) => /api\.github\.com.*quadro\/sinais\.json/.test(p.url) && p.method === 'PUT');
  igual(gh.length, 1, 'gravações no GitHub em andamento');
  contem(Buffer.from(JSON.parse(gh[0].data).content, 'base64').toString('utf8'), '"k":"pulso"', 'conteúdo gravado');
});

/* ---------- shiny anunciado numa extra: só o comprado pelo bot desce sozinho, pela descida fina de 7/12 (4/12 19h16, Magikarp shiny da Vortek77, #198217852) ---------- */
const FORMATO_EDITAR = { 'json:market.editar:id,preco,t': { exemplo: '{"t":"market.editar","id":1,"preco":2}', resposta: '', vezes: 1, primeira: 1, ultima: 1 } };
caso('4/12 19h16, Magikarp shiny da Vortek77 baixado de 1.944 para 1.847 sem o ok dela: shiny de extra sem compra do bot registrada não desce sozinho; o comum sem base segue descendo (editado em 7/12 11h59, decisão dela: o shiny que o bot comprou passa a descer 1% a cada 12 h até o zero a zero, caso mais abaixo)', () => {
  const t = Date.now(), h30 = t - 30 * 3600e3;
  const c = principal(4225, { tgChat: '1', formatos: FORMATO_EDITAR, planosExtras: {
    198217852: { nick: 'Vortek77', pid: 198217852, nome: 'Magikarp Nv 1', f: { nome: 'Magikarp', level: 1, shiny: true }, pl: null, semBase: true, criado: h30, inicio: h30, ultimaMudanca: h30, ultimoPreco: 1944, pedido: null, fixo: false, seguraAte: 0 },
    5: { nick: 'Vortek77', pid: 5, nome: 'Gengar Nv 508', f: { nome: 'Gengar', level: 508, shiny: false }, pl: null, semBase: true, criado: h30, inicio: h30, ultimaMudanca: h30, ultimoPreco: 100, pedido: null, fixo: false, seguraAte: 0 } } });
  c.T.cuidarAnunciosExtras('Vortek77', { em: t, meusEm: t, pk: [], an: [{ id: 1, pid: 198217852, preco: 1944, moeda: 'orb', f: { nome: 'Magikarp', level: 1, shiny: true } }, { id: 2, pid: 5, preco: 100, moeda: 'orb', f: { nome: 'Gengar', level: 508 } }] });
  const cmds = (c.guardado.get('quadroExtras') || { sinais: [] }).sinais.filter((s) => s.k === 'cmd' && s.a === 'mudar');
  igual(cmds.filter((s) => s.pid === 198217852).length, 0, 'mudanças de preço pedidas para o shiny');
  igual(cmds.filter((s) => s.pid === 5).length, 1, 'mudanças de preço pedidas para o comum sem base');
  igual(cmds.filter((s) => s.pid === 5)[0].p, 85, 'preço novo do comum (15% abaixo)');
});
caso('4/12 20h12, decisão dela: anúncio de shiny de extra que vence volta no mesmo preço, sem o degrau de 5%', () => {
  const t = Date.now(), d3 = t - 72 * 3600e3;
  const c = principal(4225, { tgChat: '1', formatos: FORMATO_EDITAR, planosExtras: {
    267007433: { nick: 'CapivaraZen', pid: 267007433, nome: 'Poliwrath Nv 96', f: { nome: 'Poliwrath', level: 96, shiny: true }, pl: null, semBase: true, criado: d3, inicio: d3, ultimaMudanca: d3, ultimoPreco: 5499, pedido: null, fixo: false, seguraAte: 0, expira: t - 60e3, relistes: 0 } } });
  c.T.cuidarAnunciosExtras('CapivaraZen', { em: t, meusEm: t, pk: [{ id: 267007433, nome: 'Poliwrath', level: 96, shiny: true }], an: [] });
  const cmds = (c.guardado.get('quadroExtras') || { sinais: [] }).sinais.filter((s) => s.k === 'cmd' && s.a === 'anunciar' && s.pid === 267007433);
  igual(cmds.length, 1, 'pedidos de anunciar de novo'); igual(cmds[0].p, 5499, 'preço do anúncio refeito');
});

caso('6/12 10h03, Bastiodon shiny da CapivaraZen venceu a 3.899 e ficou fora do Mercado: o anúncio some da lista antes de o pokemon aparecer na conta, e o plano espera por ele em vez de ser apagado', () => {
  const relogio = { t: Date.now() }, d3 = relogio.t - 72 * 3600e3;
  const c = principal(5833, { tgChat: '1', formatos: FORMATO_EDITAR, planosExtras: {
    138043354: { nick: 'CapivaraZen', pid: 138043354, nome: 'Bastiodon Nv 2545', f: { nome: 'Bastiodon', level: 2545, shiny: true }, pl: null, semBase: true, criado: d3, inicio: d3, ultimaMudanca: d3, ultimoPreco: 3899, pedido: null, fixo: false, seguraAte: 0, expira: relogio.t - 60e3, relistes: 0 } } });
  const bastiodon = { id: 138043354, nome: 'Bastiodon', level: 2545, shiny: true };
  const pedidos = () => (c.guardado.get('quadroExtras') || { sinais: [] }).sinais.filter((s) => s.k === 'cmd' && s.a === 'anunciar' && s.pid === 138043354);
  c.T.cuidarAnunciosExtras('CapivaraZen', { em: relogio.t, meusEm: relogio.t, pk: [], an: [] });
  igual(pedidos().length, 0, 'pedido antes de o pokemon aparecer na conta'); igual(!!c.guardado.get('planosExtras')[138043354], true, 'o plano continua guardado');
  c.T.cuidarAnunciosExtras('CapivaraZen', { em: relogio.t + 1, meusEm: relogio.t + 1, pk: [bastiodon], an: [] });
  igual(pedidos().length, 1, 'pedido de anunciar de novo quando ele aparece'); igual(pedidos()[0].p, 3899, 'shiny volta no mesmo preço');
  const vendido = principal(5833, { tgChat: '1', formatos: FORMATO_EDITAR, planosExtras: {
    138043354: { nick: 'CapivaraZen', pid: 138043354, nome: 'Bastiodon Nv 2545', f: { nome: 'Bastiodon', level: 2545, shiny: true }, pl: null, semBase: true, criado: d3, inicio: d3, ultimaMudanca: d3, ultimoPreco: 3899, pedido: null, fixo: false, seguraAte: 0, expira: relogio.t - 60e3, relistes: 0, sumiuEm: Date.now() - 31 * 60e3 } } });
  vendido.T.cuidarAnunciosExtras('CapivaraZen', { em: relogio.t, meusEm: relogio.t, pk: [], an: [] });
  igual(!!(vendido.guardado.get('planosExtras') || {})[138043354], false, 'vendido no fim do prazo: depois de 30 minutos sem aparecer, o plano sai');
});

/* ---------- teto de estoque da principal (4/12 16h04 a 18h55: 7 compras barradas com "7.840 de 7.842") ---------- */
caso('4/12 19h51, teto de estoque: a principal mede só o estoque dela (com o Lucario shiny de 3.600 da trilha de shiny caro) sobre as Gemas dela; shiny das extras e reforço do Coach ficam fora', () => {
  const t = Date.now() - 3600e3, cp = {}, bots = {}, log = [], pvp = {};
  const compra = (pid, nome, g, via, guardada) => { cp[pid] = { em: t, moeda: 'orb', bruto: g }; bots[pid] = t; log.push({ em: t, nome: nome + ' por ' + g + ' Gemas', custoG: g, pvp: !!guardada, item: false, pid, via }); if (guardada) pvp[pid] = t; };
  compra(274544717, 'Druddigon Nv 100', 500, 'regra fixa'); compra(91097538, 'Slaking Nv 768', 30, 'modelo geral'); compra(258560495, 'Charizard Nv 80', 30, 'IA'); compra(52223879, 'Charizard Nv 754', 12, 'modelo geral');
  compra(226693355, 'Lucario shiny Nv 2195', 3600, 'shiny caro (automático)', true);
  compra(227302782, 'Venusaur Nv 2003', 529, 'reforço do Coach', true);
  const c = principal(4225, { comprasPorPokemon: cp, compradosPeloBot: bots, comprasLog: log, comprasPvp: pvp,
    sorteios: [[t, 2560001, 4, 'Bastiodon shiny Nv 2545 (Q 1,03, P3, IV 113, nota 5,854) por 2.300 Gemas', 'perdeu', 138043354], [t, 2570002, 4, 'Poliwrath shiny Nv 96 (Q 1,291, P1, IV 115, nota 6,216) por 2.695 Gemas', 'perdeu', 267007433]],
    familiaSorteios: { 2560001: { levou: 'CapivaraZen', t }, 2570002: { levou: 'CapivaraZen', t } } });
  const e = c.T.folgaEstoque();
  igual(Math.round(e.parado), 4172, 'estoque da principal ao custo'); igual(Math.round(e.total), 8397, 'total da principal'); igual(Math.round(e.teto), 5458, 'teto de 65%');
  if (!(e.folga > 1000)) throw new Error('a principal devia ter folga para comprar; veio ' + e.folga);
});

/* ---------- item com número de série (5/12 01h59: Common House a 2 Gemas recusada com "0 vendas") ---------- */
caso('5/12 01h59, Common House a 2 Gemas recusada com "só 0 venda(s)": as vendas de "Common House #005513" e parecidas contam para a Common House', () => {
  const m = Math.round(Date.now() / 60000), v = (i, nome, g, dias) => [2811000 + i, m - dias * 1440, nome, 1, g * 100, 1, 0, 0];
  const c = principal(5179, { vendasItens: [v(1, 'Common House #000255', 898, 3), v(2, 'Common House #000771', 899, 2), v(3, 'Common House #004180', 862, 1), v(4, 'Common House #005338', 901, 1), v(5, 'Common House #006042', 899, 0.2), v(6, 'Common House #006243', 874, 0.1), v(7, 'Uncommon House #002225', 2400, 1), v(8, 'Common Bicycle #000101', 950, 1)] });
  const h = c.T.refItem('Common House');
  igual(h.ok, true, 'achou vendas da Common House'); igual(h.vendas, 6, 'vendas da Common House (sem a Uncommon nem a bicicleta)'); igual(Math.round(h.mediana), 899, 'mediana');
  igual(c.T.refItem('Common House #005513').vendas, 6, 'o nome com número acha as mesmas vendas');
});

/* ---------- anúncio vencido numa extra sem vaga (5/12 11h00, Scizor Nv 1351 da CoxinhaFria, #12538069) ---------- */
caso('5/12 11h00, Scizor da CoxinhaFria venceu com a conta em 10 de 10: o pedido de anunciar de novo espera a vaga, sem repetir e sem aviso; com vaga, sai um pedido só', () => {
  const t = Date.now(), d3 = t - 72 * 3600e3;
  const plano = () => ({ 12538069: { nick: 'CoxinhaFria', pid: 12538069, nome: 'Scizor Nv 1351', f: { nome: 'Scizor', level: 1351, shiny: false }, pl: null, semBase: true, criado: d3, inicio: d3, ultimaMudanca: d3, ultimoPreco: 61, pedido: null, fixo: false, seguraAte: 0, expira: t - 60e3, relistes: 0 } });
  const outros = (n) => Array.from({ length: n }, (x, i) => ({ id: 900 + i, pid: 5000 + i, preco: 100, moeda: 'gold', f: { nome: 'Lucario', level: 1000 } }));
  const pedidos = (c) => (c.guardado.get('quadroExtras') || { sinais: [] }).sinais.filter((s) => s.k === 'cmd' && s.a === 'anunciar' && s.pid === 12538069);
  const c = principal(5139, { tgChat: '1', formatos: FORMATO_EDITAR, planosExtras: plano() });
  for (let i = 0; i < 5; i++) c.T.cuidarAnunciosExtras('CoxinhaFria', { em: t, meusEm: t, versao: '1.76', pk: [{ id: 12538069, nome: 'Scizor', level: 1351 }], an: outros(10) });
  igual(pedidos(c).length, 0, 'pedidos de anunciar com a conta cheia'); igual(!!c.guardado.get('planosExtras')[12538069], true, 'o plano continua guardado');
  if (c.pedidos.some((q) => /sendMessage/.test(String(q.url || '')) && /Scizor/.test(decodeURIComponent(String(q.data || q.url || ''))))) throw new Error('mandou mensagem no Telegram com a conta cheia');
  c.T.cuidarAnunciosExtras('CoxinhaFria', { em: t, meusEm: t, versao: '1.76', pk: [{ id: 12538069, nome: 'Scizor', level: 1351 }], an: outros(9) });
  igual(pedidos(c).length, 1, 'pedidos de anunciar quando abriu vaga'); igual(pedidos(c)[0].p, 58, 'preço do anúncio refeito (um degrau abaixo de 61)');
});

/* ---------- giro da espécie (6/12 19h54 a 20h15, decisões dela depois do estudo da noite) ---------- */
const AGORA_MIN = Math.floor(Date.now() / 60e3);
const vendasShiny = (porEspecie) => { const V = []; let id = 1; for (const [nome, n] of Object.entries(porEspecie)) for (let i = 0; i < n; i++) V.push([id++, AGORA_MIN - 60 * (1 + (i % 600)), nome, 100, 5800, 120, 1100, 1, 1, 0, 300000, 0, 5000000 + id]); return V; };
const GIRO_6_12 = { vendas: vendasShiny({ Bastiodon: 14, Poliwrath: 6, Magikarp: 14, Lucario: 10, Chimchar: 143 }), censoEspecies: { t: Date.now(), lidos: 8040, total: 9108, e: { Bastiodon: 2, Poliwrath: 2, Magikarp: 10, Lucario: 7, Chimchar: 66 } }, freioCompras: false, giroCfg: { mercado: 1 } }; /* 14/12: os casos de 6/12 guardam o coeficiente do giro sozinho, por isso rodam com o de mercado em 1; o de mercado (0,7 por decisão dela em 14/12) tem caso próprio logo abaixo dos do giro */
caso('6/12 19h54, decisão dela: a estimativa de shiny é corrigida pelo giro da espécie (gira 1, média 0,7, lenta 0,6); Poliwrath, Magikarp e Lucario deixam de comprar, Bastiodon e Chimchar continuam', () => {
  const { T } = principal(5231, GIRO_6_12);
  igual(T.shinyGiro('Bastiodon').classe, 'gira', 'Bastiodon: 14 vendas no mês e 2 anunciados'); igual(T.shinyGiro('Bastiodon').coef, 1, 'coeficiente do Bastiodon');
  igual(T.shinyGiro('Poliwrath').classe, 'média', 'Poliwrath: 6 vendas e 2 anunciados'); igual(T.shinyGiro('Poliwrath').coef, 0.7, 'coeficiente do Poliwrath');
  igual(T.shinyGiro('Magikarp').classe, 'lenta', 'Magikarp: 14 vendas e 10 anunciados'); igual(T.shinyGiro('Lucario').coef, 0.6, 'coeficiente do Lucario');
  igual(T.shinyGiro('Chimchar').classe, 'gira', 'Chimchar: 143 vendas no mês valem mesmo com 66 anunciados');
  const com = (nome, preco, ia, modelo, pes) => { const k = T.shinyGiro(nome).coef, i = Math.round(ia * k), m = Math.round(modelo * k), p = Math.round(pes * k), ref = Math.min(i, m); return T.shinyForte(preco <= 0.5 * ref, preco, i, m, p) ? T.simDegrau(preco / ref, T.liquido(p), preco, ref) : 0; };
  igual(com('Poliwrath', 2695, 11500, 8158, 8000), 0, 'Poliwrath shiny a 2.695 (3/12): 47% da estimativa corrigida de 5.711');
  igual(com('Magikarp', 700, 2300, 1944, 1700), 0, 'Magikarp shiny a 700 (3/12): 60% da estimativa corrigida de 1.166');
  igual(com('Lucario', 3600, 9000, 7208, 6500), 0, 'Lucario shiny a 3.600 (1/12): 83% da estimativa corrigida de 4.325');
  igual(com('Bastiodon', 2300, 6800, 6003, 4500), 1, 'Bastiodon shiny a 2.300 (3/12): espécie que gira, compra como antes');
  igual(com('Chimchar', 1700, 5000, 4859, 3300), 1, 'Chimchar shiny a 1.700 (1/12): espécie que gira, compra como antes');
  igual(com('Magikarp', 280, 2300, 1944, 1700), 1, 'espécie lenta continua comprando no desconto fundo (24% da corrigida)');
});
caso('6/12: sem censo no bot, ou com censo de mais de 3 dias, a espécie conta como média (o prudente); 100+ vendas no mês gira mesmo sem censo', () => {
  const sem = principal(5231, { vendas: GIRO_6_12.vendas });
  igual(sem.T.shinyGiro('Bastiodon').classe, 'média', 'sem censo'); igual(sem.T.shinyGiro('Chimchar').classe, 'gira', '143 vendas sem censo');
  const velho = principal(5231, { vendas: GIRO_6_12.vendas, censoEspecies: Object.assign({}, GIRO_6_12.censoEspecies, { t: Date.now() - 4 * 864e5 }) });
  igual(velho.T.shinyGiro('Bastiodon').classe, 'média', 'censo de 4 dias');
});
caso('6/12 20h01, decisão dela: um shiny de espécie média ou lenta por vez na família; o Lucario em aberto ocupa a vaga, e espécie que gira não ocupa', () => {
  const aberta = (pid, nome, custo) => ({ compradosPeloBot: { [pid]: Date.now() - 3600e3 }, comprasPorPokemon: { [pid]: { em: Date.now() - 3600e3, moeda: 'orb', bruto: custo } }, comprasLog: [{ em: Date.now() - 3600e3, nome: nome + ' (Q 1,1, P1, IV 115, nota 5,8) por ' + custo + ' Gemas', custoG: custo, pvp: true, item: false, pid, via: 'shiny caro (automático)' }] });
  const lento = principal(5231, Object.assign({}, GIRO_6_12, aberta(226693355, 'Lucario shiny Nv 2195', 3600)));
  igual((lento.T.shinyLentoAberto() || {}).nome, 'Lucario shiny Nv 2195', 'vaga ocupada pelo Lucario');
  const gira = principal(5231, Object.assign({}, GIRO_6_12, aberta(138043354, 'Bastiodon shiny Nv 2545', 2300)));
  igual(gira.T.shinyLentoAberto(), null, 'Bastiodon em aberto não ocupa a vaga');
  igual(principal(5231, GIRO_6_12).T.shinyLentoAberto(), null, 'sem shiny em aberto a vaga está livre');
});
caso('14/12 15h08, decisão dela depois da simulação do shiny no novo meta ("sim, pode implementar": coeficiente 0,7, até 40%, só espécie que gira, um por vez): coeficiente de mercado e teste do shiny de giro', () => {
  const base = { vendas: GIRO_6_12.vendas, censoEspecies: GIRO_6_12.censoEspecies, freioCompras: 'erro' };
  const { T } = principal(10438, base);
  igual(T.shinyGiro('Bastiodon').coef, 0.7, 'espécie que gira: só o coeficiente de mercado'); igual(T.shinyGiro('Poliwrath').coef, 0.49, 'média: 0,7 do giro vezes 0,7 do mercado'); igual(T.shinyGiro('Lucario').coef, 0.42, 'lenta: 0,6 vezes 0,7');
  igual(T.simDegrau(0.30, T.liquido(4000), 1500, 5000), 0, 'freio em erro grosseiro sem o teste: 30% não compra');
  igual(T.shinyForte(true, 1500, 5000, 5200, 4000), false, 'sem o teste não é caso forte no freio em erro');
  igual(T.comandoGiro('giro teste ligar'), true, 'comando do teste');
  igual(T.simDegrau(0.30, T.liquido(4000), 1500, 5000), 1, 'com o teste, 30% da estimativa corrigida compra mesmo com o freio em erro');
  igual(T.simDegrau(0.40, T.liquido(2100), 2000, 5000), 0.5, 'até 40%'); igual(T.simDegrau(0.45, T.liquido(9000), 2250, 5000), 0, 'acima de 40% segue fora');
  igual(T.shinyForte(true, 1500, 5000, 5200, 4000), true, 'caso forte no teste');
  contem(T.freioTexto(), 'revenda comum em Gemas só entra custando até 10%', 'a revenda comum segue no freio em erro'); contem(T.freioTexto(), 'teste do shiny de giro', 'o texto do freio diz que o shiny segue o teste');
  igual(T.freioBarra(40, false, 100, false) !== '', true, 'comum que não é erro grosseiro continua barrado');
  igual(T.shinyLentoAberto(true), null, 'sem shiny em aberto a vaga do teste está livre');
  const aberta = (pid, nome, custo) => ({ compradosPeloBot: { [pid]: Date.now() - 3600e3 }, comprasPorPokemon: { [pid]: { em: Date.now() - 3600e3, moeda: 'orb', bruto: custo } }, comprasLog: [{ em: Date.now() - 3600e3, nome: nome + ' (Q 1,1, P1, IV 115, nota 5,8) por ' + custo + ' Gemas', custoG: custo, pvp: true, item: false, pid, via: 'shiny caro (automático)' }] });
  const cheio = principal(10438, Object.assign({}, base, { giroTeste: true }, aberta(138043354, 'Bastiodon shiny Nv 2545', 2300)));
  igual((cheio.T.shinyLentoAberto(true) || {}).nome, 'Bastiodon shiny Nv 2545', 'no teste até espécie que gira ocupa a vaga');
  cheio.T.comandoGiro('giro vagas 2'); igual(cheio.T.shinyLentoAberto(true), null, 'com 2 vagas cabe mais um');
  const lance = principal(10438, Object.assign({}, base, { giroTeste: true, simCompras: [[Date.now() - 5 * 60e3, 1500, 77]] }));
  igual((lance.T.shinyLentoAberto(true) || {}).classe, 'teste', 'lance de shiny dado há 5 minutos segura a vaga');
  T.comandoGiro('giro mercado 0,9'); igual(T.shinyGiro('Bastiodon').coef, 0.9, 'o coeficiente de mercado muda pelo Telegram');
  T.comandoGiro('giro teste desligar'); igual(T.simDegrau(0.30, T.liquido(4000), 1500, 5000), 0, 'desligado, volta o freio em erro');
});
caso('14/12 15h38, ok dela ("pode deixar sim esse alerta"): aviso quando os saques do jogo passam dos depósitos entre duas leituras da saúde do jogo', () => {
  const { T } = principal(10438, {});
  const l = (em, dep, saq, caixa) => ({ em, painel: { caixa: { arrecadadoUsdt: dep, sacadoUsdt: saq, emCaixaUsdt: caixa, passivoUsdt: 213705 } } }), d = 864e5, t0 = Date.now() - 3 * d;
  igual(T.avisoSaqueMaior([l(t0, 1060170, 582694, 268879), l(t0 + d, 1074231, 592230, 267803)]), '', '13 para 14/12: 14,1 mil de depósitos contra 9,5 mil de saques, não avisa');
  const av = T.avisoSaqueMaior([l(t0, 1060170, 582694, 268879), l(t0 + d, 1074231, 592230, 267803), l(t0 + 2 * d, 1082231, 604230, 263803)]);
  contem(av, 'os saques passaram dos depósitos (12 mil contra 8 mil USDT em 24 h)', 'texto do aviso'); contem(av, 'Caixa do jogo: 263,8 mil para 213,7 mil em Gemas a pagar (123%)', 'cobertura');
  contem(T.avisoSaqueMaior([l(t0, 1060170, 582694, 268879), l(t0 + d, 1065170, 592694, 263879), l(t0 + 2 * d, 1069170, 604694, 255879)]), '2 leituras seguidas', 'dias seguidos');
  igual(T.avisoSaqueMaior([l(t0, 1060170, 582694, 268879)]), '', 'com uma leitura só não compara'); igual(T.avisoSaqueMaior([{ em: t0 }, l(t0 + d, 1074231, 592230, 267803)]), '', 'leitura sem o caixa não entra');
});
caso('15/12 17h26: Key Fragment comprado a 105 com o Mercado a 114 e 115, e pedido dela das 21h42 ("eu preciso estar bem blindada quanto a esse tipo de leitura atrasada de preços"; às 21h26, "compra de fragmento só em erro muito grosseiro"): item só com outro anúncio para comparar e, no freio em erro grosseiro, só até o corte do freio', () => {
  const { T } = principal(10438, { freioCompras: 'erro' });
  igual(T.itemBarra(34, 100, true, 'erro', 0.1) !== '', true, 'Bicycle Fragment a 34 com o seguinte a 105 (lance de 15/12 21h20): no freio em erro grosseiro não entra mais');
  igual(T.itemBarra(105, 114, true, 'erro', 0.1) !== '', true, 'fragmento a 105 com o Mercado a 114: não entra');
  igual(T.itemBarra(2, 100, true, 'erro', 0.1), '', 'fragmento a 2 Gemas: erro muito grosseiro, entra');
  igual(T.itemBarra(10, 100, true, 'erro', 0.1), '', 'no corte de 10%: entra'); igual(T.itemBarra(11, 100, true, 'erro', 0.1) !== '', true, 'acima do corte: não entra');
  contem(T.itemBarra(2, 100, false, 'erro', 0.1), 'não há outro anúncio aberto', 'sem outro anúncio aberto não há preço de hoje: não entra nem a 2 Gemas');
  contem(T.itemBarra(40, 100, false, '', 0.1), 'não há outro anúncio aberto', 'a trava do anúncio para comparar vale com o freio solto também');
  igual(T.itemBarra(40, 100, true, '', 0.1), '', 'com o freio solto e outro anúncio para comparar, segue a regra de sempre'); igual(T.itemBarra(40, 100, true, 'tudo', 0.1), '', 'o freio comum não muda o item');
  contem(T.freioTexto(), 'Item só em erro muito grosseiro (até 10% do preço', 'o texto do freio diz a regra do item');
});
caso('6/12: os números do giro mudam pelo Telegram ("giro lenta 0,5", "giro dias 8 25", "giro vendas 150"), nunca fixos no código', () => {
  const c = principal(5231, GIRO_6_12);
  igual(c.T.comandoGiro('giro lenta 0,5'), true, 'comando reconhecido'); igual(c.T.shinyGiro('Magikarp').coef, 0.5, 'coeficiente novo da lenta');
  c.T.comandoGiro('giro dias 5 25'); igual(c.T.shinyGiro('Bastiodon').classe, 'média', 'com o limite de 5 dias o Bastiodon (6 dias) deixa de girar');
  c.T.comandoGiro('giro vendas 150'); igual(c.T.shinyGiro('Chimchar').classe, 'média', 'com 150 vendas de corte o Chimchar (143, 16 dias) vira média');
  igual(c.T.comandoGiro('giro lenta 3'), true, 'coeficiente acima de 1 é recusado com explicação'); igual(c.T.shinyGiro('Magikarp').coef, 0.5, 'e não muda nada');
  igual(c.T.comandoGiro('girar'), false, 'outra palavra não é o comando');
});

/* ---------- freio de compras (5/12 19h22; a chave separada da faixa de 40% a 50% saiu às 19h32 a pedido dela) ---------- */
caso('5/12 19h22, decisão dela: com o freio de compras, shiny só até 25% da estimativa e revenda comum só a absurda e o quase de graça', () => {
  const { T } = principal(5231);
  igual(T.shinyForte(true, 2300, 7500, 6003, 4500), false, 'Bastiodon shiny a 2.300 (38%)'); igual(T.simDegrau(2300 / 6003, T.liquido(4500), 2300, 6003), 0, 'fatia do saldo do Bastiodon');
  igual(T.shinyForte(true, 2695, 10000, 8158, 6500), false, 'Poliwrath shiny a 2.695 (33%)');
  igual(T.shinyForte(true, 1115, 6800, 8200, 4000), true, 'Charmander shiny a 1.115 (16%) continua'); igual(T.simDegrau(1115 / 6800, T.liquido(4000), 1115, 6800), 1, 'fatia do saldo do Charmander');
  contem(T.travaRevenda(50, 60, 30, null, false), 'freio de compras', 'compra comum de 50 Gemas');
  contem(T.travaRevenda(10, 30, 30, null, false), 'freio de compras', 'compra comum de 10 Gemas');
  igual(T.travaRevenda(400, 1100, 120, null, true), '', 'compra absurda passa'); igual(T.travaRevenda(0.5, 40, 30, null, false), '', 'quase de graça passa');
  const solto = principal(5231, { freioCompras: false });
  igual(solto.T.travaRevenda(50, 60, 30, null, false), '', 'com o freio solto a compra comum volta');
  igual(solto.T.shinyForte(true, 3600, 8500, 7208, 6500), false, 'com o freio solto o Lucario a 3.600 (50%) não volta: a faixa de 40% a 50% saiu em 6/12 19h54, decisão dela');
  igual(solto.T.shinyForte(true, 2300, 7500, 6003, 4500), true, 'com o freio solto a regra vai até 40% (Bastiodon a 2.300, 38%)');
  const soShiny = principal(5231, { freioCompras: 'shiny' });
  igual(soShiny.T.travaRevenda(50, 60, 30, null, false), '', 'freio só nos shiny: a compra comum passa'); igual(soShiny.T.shinyForte(true, 2300, 7500, 6003, 4500), false, 'freio só nos shiny: Bastiodon a 38% não passa');
});

caso('5/12 19h21, pedido dela: o bot guarda cada preço em que um shiny foi visto (só coleta); preço repetido não entra de novo', () => {
  const { T } = principal(5231);
  const ad = (id, preco) => ({ id, pokemonId: 267007433, preco, moeda: 'orb', tipo: 'pokemon', ficha: { id: 267007433, nome: 'Poliwrath', level: 96, shiny: true } });
  T.shinyPrecoAnotar(ad(2561001, 6500), 6500); T.shinyPrecoAnotar(ad(2561001, 6500), 6500); T.shinyPrecoAnotar(ad(2565002, 5000), 5000); T.shinyPrecoAnotar(ad(2570003, 3500), 3500);
  const txt = T.shinyPrecosTexto(), linha = txt.split('\n').find((l) => l.startsWith('267007433 |')) || '';
  contem(linha, 'Poliwrath Nv 96', 'nome na linha'); igual(linha.split(' ; ').length, 3, 'preços guardados do Poliwrath');
  contem(linha, ', 6500, 2561001', 'primeiro preço'); contem(linha, ', 3500, 2570003', 'último preço');
});

caso('6/12 06h33, "mudar #226693355 4799" respondeu "Não achei anúncio seu" com o Lucario shiny anunciado: lista que o jogo não mandou não é lista vazia', () => {
  const { T } = principal(5122);
  const semLista = T.meusLidos(null); igual(semLista.semResposta, true, 'sem resposta do jogo'); igual(semLista.linhas.length, 0, 'linhas sem resposta');
  const lida = T.meusLidos({ quando: 1, linhas: [{ id: 2601596, pokemonId: 226693355, tipo: 'pokemon', preco: 5199, moeda: 'orb', ficha: { nome: 'Lucario', level: 2195, shiny: true } }, { id: 7, tipo: 'item', preco: 5 }] });
  igual(lida.semResposta, false, 'lista que chegou'); igual(lida.linhas.length, 1, 'só os anúncios de pokemon'); igual(T.acharAnuncio(lida.linhas, '#226693355').length, 1, 'o Lucario é achado pelo código');
  igual(T.meusLidos({ quando: 1, linhas: [] }).semResposta, false, 'lista vazia de verdade continua valendo como resposta');
  contem(T.semListaTxt('mudar #226693355 4799'), 'Mande de novo: "mudar #226693355 4799"', 'a mensagem devolve o comando pronto');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  igual(fonte.split('if (sem) return enviar(semListaTxt(').length - 1, 4, 'mudar, cancelar, fixar e a compra pela extra avisam a falta de resposta');
  contem(fonte, "meusAgora((ls, sem) => {\n      if (sem) return fim();", 'a escada de preço não roda sem a lista');
});

caso('6/12 16h05, decisão dela: revenda comum paga em Coins só com lucro previsto de 100 Gemas ou mais (Hitmonchan a 50 mi com lucro ~50 e Scyther a 250 mi com lucro ~72 não entram mais); em Gemas nada muda', () => {
  const { T } = principal(5833);
  igual(T.lucroMinimo(10, 'orb'), 30, 'em Gemas, custo 10'); igual(T.lucroMinimo(10), 30, 'sem moeda vale a regra das Gemas'); igual(T.lucroMinimo(500, 'orb'), 150, 'em Gemas, 30% do custo');
  igual(T.lucroMinimo(10, 'gold'), 100, 'Hitmonchan a 50 mi de Coins (10 Gemas): mínimo 100, o lucro previsto era ~50'); igual(T.lucroMinimo(50, 'gold'), 100, 'Scyther a 250 mi (50 Gemas): mínimo 100, o lucro previsto era ~72');
  igual(T.lucroMinimo(500, 'gold'), 150, 'em Coins, compra grande segue os 30% do custo'); igual(T.pessimistaMinimo(10, 'gold'), 50, 'no pessimista, metade');
  const ajustado = principal(5833, { v3Cfg: { lucroMinCoins: 60 } }); igual(ajustado.T.lucroMinimo(10, 'gold'), 60, 'ela mudou com "lucro coins 60"'); igual(ajustado.T.lucroMinCoins(), 60, 'valor lido do ajuste dela');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  contem(fonte, "min = lucroMinimo(custo, r.moeda), minPes", 'a regra de sempre mede com a moeda do anúncio'); contem(fonte, "min = lucroMinimo(gasto, r.moeda)", 'a IA mede com a moeda do anúncio');
  contem(fonte, "if (cg.lucro < lucroMinimo(custo, r.moeda))", 'o modelo geral mede com a moeda do anúncio');
  contem(fonte, "r.preco <= EXTRA_COINS_ERRO) sinalSoExtras(r, 'erro em Coins'", 'o quase de graça em Coins continua por fora');
});

/* Casos que ainda falham de propósito: ficam anotados e não seguram a publicação. Saem daqui para a lista de cima quando a correção for aprovada por ela. */
/* ---------- 7/12, auditoria linha a linha de 6/12 (ok dela em 7/12 09h33: "os erros, já pode corrigir") ---------- */
caso('7/12, auditoria D14: a marca de pergunta com botão vale 15 min; antes nunca desligava e a escada de shiny, lendário e TM parava de propor degrau até a página recarregar', () => {
  const relogio = { t: 1.8e12 };
  const c = carregar(path.join(RAIZ, 'pokeidle-monitor.user.js'), { tela: { '#tr-gemas': '5000', '#tr-gold': '10000000', '#tr-nick': 'biafontenelle' }, guardado: { tgChat: '1' }, antes: (j) => { j.Date = class extends Date { static now() { return relogio.t; } }; } });
  const T = c.T;
  igual(T.perguntaAberta(), false, 'sem pergunta feita, a escada manual pode propor');
  T.propor('pergunta de teste (uma compra, a casa, um ovo)', () => {});
  igual(T.perguntaAberta(), true, 'logo depois de uma pergunta, a escada manual espera');
  relogio.t += 14 * 60e3; igual(T.perguntaAberta(), true, '14 min depois ainda espera');
  relogio.t += 2 * 60e3; igual(T.perguntaAberta(), false, '16 min depois a escada manual volta a propor (antes só voltava com F5)');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  contem(fonte, 'if (perguntaAberta() || agora - (pl.ultimaProposta || 0) < VENDA_DEGRAU_H * 3600e3) continue;', 'o degrau do anúncio manual olha o prazo da pergunta');
  igual(fonte.indexOf('&& !perguntaAberta() && !(pl.seguraAte > agora)'), -1, 'a pergunta de ir abaixo do piso saiu em 18/12 (decisão dela: desce sozinho)');
  igual(fonte.indexOf('pendente = {'), -1, 'a marca sem prazo saiu do código');
});

caso('7/12, auditoria A1: com o bot pausado nenhum aviso de lance vai para as extras (a trilha de shiny e o "só para as extras" avisavam sem olhar a pausa); a cautela por espécie vale do mesmo jeito', () => {
  const lancesNoQuadro = (c) => ((c.guardado.get('quadroExtras') || {}).sinais || []).filter((s) => s.k === 'lance').length;
  const depois = () => ({ compravelEm: Date.now() + 30e3 });
  const contaShiny = { pes: 2000, b: { justo: 2400 }, co: 2400, pi: 2000 };
  let c = principal(5231, { lancePausado: true, freioCompras: false });
  igual(c.T.sinalExtras(anuncio(41, 'Numel', 1128, 900, true, depois()), 'shiny caro (automático)', true, contaShiny), false, 'pausado: a trilha de shiny não avisa as extras');
  igual(c.T.sinalSoExtras(anuncio(42, 'Tyranitar', 1500, 300, false, depois()), 'modelo geral', { saida: 700, pes: 600 }, 'caso de teste'), false, 'pausado: o "só para as extras" não avisa');
  igual(lancesNoQuadro(c), 0, 'pausado: nenhum lance publicado no quadro das extras');
  c.T.salvar('lancePausado', false);
  igual(c.T.sinalExtras(anuncio(41, 'Numel', 1128, 900, true, depois()), 'shiny caro (automático)', true, contaShiny), true, 'retomado: o mesmo shiny é avisado');
  igual(c.T.sinalSoExtras(anuncio(42, 'Tyranitar', 1500, 300, false, depois()), 'modelo geral', { saida: 700, pes: 600 }, 'caso de teste'), true, 'retomado: o "só para as extras" avisa');
  igual(lancesNoQuadro(c), 2, 'retomado: os dois lances no quadro');
  c = principal(5231, { freioCompras: false, cautela: { druddigon: { pct: 50, ate: Date.now() + 864e5 } } });
  igual(c.T.sinalExtras(anuncio(43, 'Druddigon', 1500, 900, true, depois()), 'shiny caro (automático)', true, contaShiny), false, 'espécie em cautela: a trilha de shiny não avisa as extras (a principal também recusa)');
  igual(c.T.sinalExtras(anuncio(44, 'Druddigon', 1500, 300, false, depois()), 'regra fixa', false, { saida: 700 }), true, 'dentro da cautela (300 de 700 esperados, limite de 50%): avisa');
  igual(lancesNoQuadro(c), 1, 'cautela: só o que passou foi ao quadro');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  contem(fonte, "if (!lances.has(r.id)) return; /* 7/12: a função central recusou", 'a trilha de shiny não registra "dei o lance" quando a função central recusou');
});

caso('1/12, Charmander shiny comprado pela trilha por 1.115 e vendido a 5.800 (recebido 5.225): a venda saía como "uso de PvP" e o lucro de 4.110 ficava fora das Fechadas (auditoria C5)', () => {
  const em = Date.now() - 5 * 864e5;
  const compra = { em, nome: 'Charmander shiny Nv 20 (Q 1,314, P1, IV 130, nota 5,894) por 1.115 Gemas', via: 'shiny caro (automático)', pvp: true, pid: 176128009, custoG: 1115 };
  const venda = { em: em + 6 * 3600e3, nome: 'Charmander Nv 20', recebidoG: 5225, custoG: 1115, bruto: 5800, brutoG: 5800, pid: 176128009, tipo: 'uso' };
  const compraTime = { em, nome: 'Weavile Nv 2256 (Q 1,586, P2, IV 160, nota 3,682) por 500 Gemas', via: 'PvP a preço justo', pvp: true, foiParaPvp: true, pid: 111490729, custoG: 500 };
  const vendaTime = { em: em + 9 * 3600e3, nome: 'Weavile Nv 2256', recebidoG: 474, custoG: 500, bruto: 512, brutoG: 512, pid: 111490729, tipo: 'uso' };
  const { T } = principal(5000, { comprasLog: [compra, compraTime], vendasLog: [venda, vendaTime] });
  igual(T.vendaDeRevenda(venda), true, 'a venda antiga do shiny da trilha, gravada como uso, conta como revenda');
  igual(T.vendaDeRevenda(vendaTime), false, 'a venda de quem foi comprado para o time continua fora');
  const f = T.medirCompras().fechadas;
  igual(f.length, 1, 'vendas fechadas na medição'); igual(Math.round(f[0].lucro), 4110, 'lucro do Charmander nas Fechadas');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  contem(fonte, "const pvpUso = (est('comprasPvp', {}) || {})[l.pokemonId] && !ehShinyDeRevenda(l.pokemonId);", 'a venda nova do shiny da trilha já é gravada como revenda');
  contem(fonte, 'const rev = vendas.filter(vendaDeRevenda);', 'o balanço das 23h usa a mesma regra');
});

caso('7/12, auditoria G1: preço digitado com um dígito a menos ("mudar #código 129" no lugar de 1299) vira pergunta com botão em vez de sair na hora; queda de até 40% e anúncio acima do custo seguem direto', () => {
  const formatos = { 'json:market.editar:t,id,preco': { exemplo: JSON.stringify({ t: 'market.editar', id: 1, preco: 1 }) } };
  const dados = () => ({ Vortek77: { v: 1, nick: 'Vortek77', em: Date.now(), orbs: 500, gold: 1, pk: [], an: [{ pid: 198217852, preco: 1299, moeda: 'orb', f: { id: 198217852, nome: 'Magikarp', level: 700, shiny: true, nota: 5.5, potencia: 1 } }] } });
  const c = principal(5000, { tgChat: '1', familiaNicks: ['Vortek77'], formatos, extrasDados: dados() }), T = c.T;
  contem(T.avisoPreco(129, 1299, 0), 'queda de 90%', 'mudar de 1.299 para 129');
  igual(T.avisoPreco(4099, 4799, 0), '', 'mudar de 4.799 para 4.099 (15% a menos) segue direto');
  igual(T.avisoPreco(780, 1299, 0), '', 'queda de 40% segue direto');
  contem(T.avisoPreco(180, 0, 680), 'custou 680', 'anunciar a 180 o que custou 680');
  igual(T.avisoPreco(1800, 0, 680), '', 'anunciar acima do custo segue direto');
  igual(T.avisoPreco(500, 0, 0), '', 'sem custo conhecido (captura) não há o que comparar');
  const mudancas = () => ((c.guardado.get('quadroExtras') || {}).sinais || []).filter((s) => s.k === 'cmd' && s.a === 'mudar');
  T.tgComando('vortek mudar #198217852 129', {});
  igual(mudancas().length, 0, 'extra: 129 no lugar de 1299 não vai para a conta sem o ok');
  T.tgComando('vortek mudar #198217852 1199', {});
  igual(mudancas().length, 1, 'extra: 1.199 (8% a menos) vai direto'); igual(mudancas()[0].p, 1199, 'preço mandado à extra');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  contem(fonte, "const aviso = direto ? avisoPreco(novo, r.preco, 0) : '';", 'o "mudar" da principal passa pela mesma conferência');
  contem(fonte, "const avisoP = precoDado ? avisoPreco(precoDado, 0, custoEmGemas(p.id)) : '';", 'o "anunciar #código PREÇO" da principal confere o custo');
  contem(fonte, 'const aviso = avisoPreco(precoDado, 0, custoExtra(pid));', 'o "anunciar #código PREÇO" da extra também');
});
caso('7/12, auditoria O2 e O5: a medição das compras das extras acha a venda pelo código do pokemon (índice) com o mesmo resultado de antes: vendida, em aberto, e venda nos 6 min do próprio sorteio fora', () => {
  const t = Date.now() - 2 * 864e5, min = (ms) => Math.round(ms / 60e3);
  const venda = (id, quandoMs, nome, gemas, pid) => [id, min(quandoMs), nome, 800, 3900, 120, 1700, 2, 0, 0, gemas * 100, 0, pid];
  const g = { familiaSorteios: { 3001: { levou: 'Vortek77', t, desc: 'Tyranitar Nv 800 (Q 1,7, P2, IV 120, nota 3,9) por 50 Gemas' }, 3002: { levou: 'CapivaraZen', t, desc: 'Garchomp Nv 900 (Q 1,7, P2, IV 120, nota 3,9) por 80 Gemas' }, 3003: { levou: 'CoxinhaFria', t, desc: 'Scizor Nv 700 (Q 1,7, P2, IV 120, nota 3,9) por 40 Gemas' } },
    sorteios: [[t, 3001, 5, 'Tyranitar Nv 800 (Q 1,7, P2, IV 120, nota 3,9) por 50 Gemas', 'levou a Vortek77 (família)', 555001], [t, 3002, 5, 'Garchomp Nv 900 (Q 1,7, P2, IV 120, nota 3,9) por 80 Gemas', 'levou a CapivaraZen (família)', 555002], [t, 3003, 5, 'Scizor Nv 700 (Q 1,7, P2, IV 120, nota 3,9) por 40 Gemas', 'levou a CoxinhaFria (família)', 555003]],
    vendas: [venda(1, t + 60e3, 'Tyranitar', 50, 555001), venda(2, t + 5 * 3600e3, 'Tyranitar', 120, 555001), venda(3, t + 9 * 3600e3, 'Tyranitar', 200, 555001), venda(4, t + 2 * 60e3, 'Scizor', 40, 555003), venda(5, t + 3600e3, 'Outro', 10, 999)],
    viaLance: { 3001: ['regra', t] }, sinaisExtras: [[t, 3002, 'gemas25', 'modelo geral', 'Garchomp', 30], [t, 3002, 'gemas25', 'IA', 'Garchomp', 30]] };
  const m = principal(5000, g).T.medirCompras();
  igual(m.fechadas.length, 1, 'uma compra de extra vendida'); igual(m.fechadas[0].via, 'extra Vortek77', 'de quem'); igual(m.fechadas[0].caminho, 'regra', 'o caminho vem do registro do lance');
  igual(Math.round(m.fechadas[0].recebido), 104, 'a venda que conta é a primeira depois de 6 min do sorteio (120 Gemas, líquido 104), não a do próprio sorteio nem a última');
  igual(m.abertas.length, 2, 'duas em aberto'); igual(m.abertas.map((a) => a.pid).sort().join(','), '555002,555003', 'quais: a sem venda e a que só tem a venda do próprio sorteio');
  igual(typeof m.abertas.find((a) => a.pid === 555002).caminho, 'string', 'sem registro do lance, o caminho vem do primeiro sinal guardado');
});

caso('7/12, auditoria O4: a correção do modelo pelo mercado recente guarda a previsão de cada venda; a segunda passada dá o mesmo resultado sem refazer nenhuma previsão (antes refazia todas, de hora em hora)', () => {
  const relogio = { t: Date.now() }, agendados = [], min = Math.round(relogio.t / 60e3);
  const vendas = []; for (let i = 0; i < 100; i++) vendas.push([7000 + i, min - 60 - i, 'Abomasnow', 500 + 10 * i, 3600 + 5 * i, 110, 1700, 1 + (i % 4), 0, 0, (30 + i) * 100, 0, 880000 + i]);
  const c = carregar(path.join(RAIZ, 'pokeidle-monitor.user.js'), { tela: { '#tr-gemas': '5000', '#tr-gold': '10000000', '#tr-nick': 'biafontenelle' },
    guardado: { modeloNovo: JSON.parse(require('fs').readFileSync(path.join(RAIZ, 'modelo-preco.json'), 'utf8')), vendas },
    antes: (j) => { j.Date = class extends Date { static now() { return relogio.t; } }; j.setTimeout = (fn) => { agendados.push(fn); return agendados.length; }; } });
  /* o bot tem fila própria de temporizadores: cada volta adianta o relógio meio segundo e chama a bomba dessa fila, até a conta fechar */
  const passada = () => { c.guardado.delete('v3Drift'); c.T.v3DriftCalc(); let voltas = 0; while (!c.guardado.get('v3Drift') && voltas < 20) { relogio.t += 500; agendados[agendados.length - 1](); voltas++; } const d = c.guardado.get('v3Drift') || {}; return { voltas, d: JSON.stringify([d.f, d.n]) }; };
  const a = passada();
  igual(a.voltas, 2, 'primeira passada: 100 previsões novas em pedaços de 40, soltando a tela entre eles (duas pausas)');
  igual(c.T.v3DriftGuardadas(), 100, 'previsões guardadas depois da primeira passada');
  igual((c.guardado.get('v3Drift').n || []).reduce((t, x) => t + x, 0), 100, 'as 100 vendas entraram na conta');
  const b = passada();
  igual(b.voltas, 0, 'segunda passada: nenhuma previsão nova, fecha na hora'); igual(b.d, a.d, 'mesmo resultado');
});

caso('7/12, auditoria O1: as partidas de PvP guardadas ficam na memória da aba (uma leitura do armazenamento, não uma por partida) e cada partida nova continua sendo gravada', () => {
  const guardado0 = { pvpTimes: [[1, 1, 1, 10, 100, 60, 100, [], []]], pvpPares: [[1, []]] };
  const c = principal(5000, guardado0); let leituras = 0; const ler0 = c.janela.GM_getValue;
  c.janela.GM_getValue = (k, p) => { if (k === 'pvpTimes') leituras++; return ler0(k, p); };
  const partida = (id) => JSON.stringify({ t: 'pvp', partida: { id, venci: true, delta: 12, antes: 100, duracaoMs: 60000, meuLado: 1, oponente: { pontos: 110 }, replay: { atores: [{ g: 0, e: 'Blastoise', s: 1, nv: 300, mhp: 1000, alc: 1, cs: 2 }, { g: 1, e: 'Tyranitar', s: 2, nv: 300, mhp: 1000, alc: 1, cs: 9 }], quadros: [{ t: 1000, a: [1, 2, 0, 500, 100, 0], x: [] }, { t: 2000, a: [1, 2, 0, 500, 100, 0], x: [2] }] } } });
  c.T.pvpPartidaEvento(partida(11)); c.T.pvpPartidaEvento(partida(12)); c.T.pvpPartidaEvento(partida(12)); c.T.pvpPartidaEvento(partida(13));
  igual(leituras, 1, 'leituras das partidas guardadas em 4 eventos');
  igual(c.guardado.get('pvpTimes').map((x) => x[0]).join(','), '1,11,12,13', 'as partidas novas foram gravadas, sem repetir a 12');
  igual(c.guardado.get('pvpPares').length, 4, 'os pares de cada partida também');
  igual(c.guardado.get('pvpTimes')[1][7][0][5], 1000, 'dano causado pelo meu pokemon na partida 11');
});

caso('7/12, auditoria D9: com o bot pausado a ordem de reforço não fica marcada "com lance" (antes ficava, nada era comprado e o aviso "o lance não virou compra" vinha de 15 em 15 min); sem pausa, o lance é marcado e a ordem guarda', () => {
  const { T, ficha } = timeDeTeste(); T.comandoOrdem('ordem tanque garchomp 2000');
  const o = T.reforcoCfg().ordens[0], f = ficha('Rhyperior', 1609, 5, 1.585, 16), m = T.reforcoMede(o, f);
  const r = { id: 4242, moeda: 'orb', preco: 900, precoUnit: 900, tipo: 'pokemon', pokemonId: f.id, ficha: f, compravelEm: Date.now() + 60e3 };
  T.salvar('lancePausado', true);
  igual(T.reforcoComprar(o.n, r, f, m, { txt: 'teste' }), false, 'pausado: não comprou'); igual(T.reforcoCfg().ordens[0].lance, undefined, 'pausado: a ordem segue sem lance');
  T.salvar('lancePausado', false);
  igual(T.reforcoComprar(o.n, r, f, m, { txt: 'teste' }), true, 'sem pausa: lance marcado'); igual(T.reforcoCfg().ordens[0].lance.id, 4242, 'a ordem guarda o lance');
});

caso('7/12, auditoria O3: a montagem do histórico de 3 em 3 h (trava a tela por até 17 s) espera ela parar de mexer no jogo, por no máximo 1 h', () => {
  const t = Date.now(), T = principal(5000, { ghHistEm: t - 3 * 3600e3 - 10 * 60e3 }).T;
  igual(T.ghHoraDoHistorico(t, false), true, 'venceu há 10 min e ela não está mexendo: monta');
  igual(T.ghHoraDoHistorico(t, true), false, 'venceu há 10 min e ela está mexendo: espera');
  igual(T.ghHoraDoHistorico(t + 55 * 60e3, true), true, 'venceu há mais de 1 h: monta mesmo com ela mexendo');
  igual(T.ghHoraDoHistorico(t - 20 * 60e3, false), false, 'ainda não venceu: não monta');
});

caso('7/12, auditoria D13: captura que caiu no Depot e ainda não foi lida na conta entra na venda ao NPC com a nota da régua do jogo, calculada pelos dados do evento (antes: nota 0 de mentira, e um P3 bom podia ser vendido); sem a tabela de espécies a venda para nela', () => {
  const { T, fx } = timeDeTeste(), e = fx.especies.find((x) => x.name === 'Rhyperior');
  const ev = (id, q, pot, iv) => ({ id, nome: 'Rhyperior', level: 40, shiny: false, quality: q, speciesId: e.pokeId, potencia: pot, ivs: { hp: iv, atk: iv, def: iv, spAtk: iv, spDef: iv, speed: iv } });
  const ctx = { pvp: new Set(), fila: new Set(), pend: new Set(), ativo: 0, semValor: new Set() };
  const ruim = T.fichaCapturaDepot(1, ev(1, 0.85, 1, 2)), boa = T.fichaCapturaDepot(2, ev(2, 1.75, 3, 31));
  igual(ruim.nota < 3.5, true, 'P1 de qualidade 0,85 e IV 2: nota baixa (' + ruim.nota + ')'); igual(T.ehLixo(ruim, ctx), true, 'é lixo, vai ao NPC');
  igual(boa.nota >= 3.5, true, 'P3 de qualidade 1,75 e IV 31: nota alta (' + boa.nota + ')'); igual(T.ehLixo(boa, ctx), false, 'não é lixo: a venda para nele');
  igual(boa.nome, 'Rhyperior', 'a ficha leva o nome de verdade (lendário fica protegido pelo nome)');
  const semTabela = principal(5000, {}).T, cega = semTabela.fichaCapturaDepot(3, ev(3, 0.85, 1, 2));
  igual(cega.nota, null, 'sem a tabela de espécies não há nota'); igual(semTabela.ehLixo(cega, ctx), false, 'sem nota não é vendida');
});

caso('7/12, auditoria D16 (raiz do "custo perdido no reanúncio da extra"): o que a extra pagou fica guardado por pokemon quando o relatório dela confirma a compra, e continua lá depois que a memória dos sinais de lance é podada', () => {
  const t = Date.now() - 3600e3, c = principal(5000, { lancePid: { 5001: { pid: 777001, g: 150, t, esp: 320 }, 5002: { pid: 777002, g: 90, t, esp: 200 } } }), T = c.T;
  const d = new Date(t), dois = (n) => String(n).padStart(2, '0'), quando = dois(d.getDate()) + '/' + dois(d.getMonth() + 1) + ' ' + dois(d.getHours()) + ':' + dois(d.getMinutes()) + ':' + dois(d.getSeconds());
  const linha = (id, fim) => [quando, 'principal', 'lance', id, 'gemas25', 'modelo geral', '150', 'pedi a compra', fim, 'Tyranitar Nv 800 por 150 Gemas'].join(' | ');
  T.lerSinaisDaExtra('Vortek77', '## Sinais recebidos\n' + linha(5001, 'sorteio: GANHOU') + '\n' + linha(5002, 'sorteio: perdeu') + '\n## Outra seção\n');
  igual(T.custoExtra(777001), 150, 'custo da compra confirmada'); igual(T.custoExtra(777002), 90, 'sorteio perdido: só o sinal, que segue como reserva');
  igual(JSON.stringify(c.guardado.get('comprasExtras')), JSON.stringify({ 777001: { g: 150, t, esp: 320, nick: 'Vortek77', an: 5001 } }), 'só a compra confirmada é guardada, com a conta e o anúncio');
  T.salvar('lancePid', {});
  igual(T.custoExtra(777001), 150, 'depois de a memória dos sinais ser podada, o custo continua (antes virava 0)'); igual(T.custoExtra(777002), 0, 'o que não foi comprado some com o sinal');
});

caso('7/12 10h11, decisão dela (C6 da auditoria): anúncio de shiny da principal que está para vencer é estendido por 2 dias no mesmo preço, como os outros anúncios (antes vencia e ficava fora do Mercado até ela mandar "anunciar"); preço fixado por ela e a quinta vez continuam só com o aviso', () => {
  const T = principal(5000, {}).T, fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  igual(T.estendeAoVencer({ manual: 'shiny' }), true, 'plano manual de shiny, primeira vez: estende');
  igual(T.estendeAoVencer({ manual: 'shiny', estendidos: 3 }), true, 'quarta vez: estende');
  igual(T.estendeAoVencer({ manual: 'shiny', estendidos: 4 }), false, 'depois de 4 vezes: só o aviso');
  igual(T.estendeAoVencer({ fixo: true }), false, 'preço fixado por ela: só o aviso');
  contem(fonte, "if (estendeAoVencer(pl)) {\n              pl.estendidos = (pl.estendidos || 0) + 1; pl.avisouVencer = false; salvarPlanos();\n              pedirAoJogo({ t: 'market.estender', id: r.id, dias: 2 });", 'a extensão não olha mais se é shiny e não mexe no preço');
  igual(fonte.includes('!(r.ficha && r.ficha.shiny)) {'), false, 'a exceção do shiny saiu');
});

/* ---------- 7/12 11h59, decisão dela: shiny comprado pelo bot desce 1% a cada 12 h até o zero a zero, nas quatro contas ---------- */
const compraShinyDaExtra = (t) => ({ familiaSorteios: { 2700001: { levou: 'Vortek77', t, desc: 'Magikarp shiny Nv 1 (Q 1,041, P1, IV 118, nota 4,515) por 700 Gemas' } },
  sorteios: [[t, 2700001, 3, 'Magikarp shiny Nv 1 (Q 1,041, P1, IV 118, nota 4,515) por 700 Gemas', 'levou a Vortek77 (família)', 198217852]] });
const planoMagikarp = (ultimaMudanca, extra) => ({ 198217852: Object.assign({ nick: 'Vortek77', pid: 198217852, nome: 'Magikarp Nv 1', f: { nome: 'Magikarp', level: 1, shiny: true }, pl: null, semBase: true, criado: ultimaMudanca, inicio: ultimaMudanca, ultimaMudanca, ultimoPreco: 1399, pedido: null, fixo: false, seguraAte: 0 }, extra || {}) });
const magikarpAnunciado = (t, preco) => ({ em: t, meusEm: t, pk: [], an: [{ id: 1, pid: 198217852, preco, moeda: 'orb', f: { nome: 'Magikarp', level: 1, shiny: true } }] });
const mudancasDoMagikarp = (c) => (c.guardado.get('quadroExtras') || { sinais: [] }).sinais.filter((x) => x.k === 'cmd' && x.a === 'mudar' && x.pid === 198217852);
caso('7/12 11h59, decisão dela: Magikarp shiny da Vortek77 (comprado pelo bot por 700, anunciado a 1.399) desce 1% depois de 12 h sem mudança; antes das 12 h, com o preço fixado por ela ou com a descida desligada, não desce', () => {
  const t = Date.now(), compra = compraShinyDaExtra(t - 4 * 864e5), base = Object.assign({ tgChat: '1', formatos: FORMATO_EDITAR }, compra);
  const rodar = (guardado, preco) => { const c = principal(4225, Object.assign({}, base, guardado)); c.T.cuidarAnunciosExtras('Vortek77', magikarpAnunciado(t, preco || 1399)); return c; };
  const desce = rodar({ planosExtras: planoMagikarp(t - 13 * 3600e3) });
  igual(desce.T.custoShinyDoBot(198217852), 700, 'o custo vem da medição das compras, mesmo sem a memória dos sinais de lance');
  igual(mudancasDoMagikarp(desce).length, 1, 'mudanças de preço pedidas depois de 13 h'); igual(mudancasDoMagikarp(desce)[0].p, 1385, 'preço novo: 1% abaixo de 1.399');
  contem(ultimoRegistro(desce.T), 'shiny comprado pelo bot: 1% a cada 12 h até o zero a zero de', 'o relatório diz por que desceu');
  igual(mudancasDoMagikarp(rodar({ planosExtras: planoMagikarp(t - 11 * 3600e3) })).length, 0, 'com 11 h da última mudança');
  igual(mudancasDoMagikarp(rodar({ planosExtras: planoMagikarp(t - 13 * 3600e3, { fixo: true }) })).length, 0, 'com o preço fixado por ela');
  igual(mudancasDoMagikarp(rodar({ planosExtras: planoMagikarp(t - 13 * 3600e3), descidaShiny: { ligada: false } })).length, 0, 'com a descida desligada por ela');
  const outro = rodar({ planosExtras: planoMagikarp(t - 13 * 3600e3), descidaShiny: { pct: 2, horas: 6 } });
  igual(mudancasDoMagikarp(outro)[0].p, 1371, 'os dois números são dela: com "descida shiny 2 6" o degrau é de 2%');
});
caso('7/12 11h59, decisão dela: a descida do shiny comprado pelo bot para no zero a zero (o preço em que ela recebe o que pagou) e avisa uma vez só', () => {
  const t = Date.now(), compra = compraShinyDaExtra(t - 20 * 864e5), T0 = principal(4225, {}).T, zero = T0.precoParaLiquido(700);
  igual(T0.descidaShiny(1, 5000, 0, t), null, 'shiny sem compra do bot registrada: a descida não vale, segue o ok dela');
  const c = principal(4225, Object.assign({ tgChat: '1', formatos: FORMATO_EDITAR, planosExtras: planoMagikarp(t - 13 * 3600e3, { ultimoPreco: zero + 3 }) }, compra));
  c.T.cuidarAnunciosExtras('Vortek77', magikarpAnunciado(t, zero + 3));
  igual(mudancasDoMagikarp(c)[0].p, zero, '3 Gemas acima do zero a zero: o degrau de 1% para no zero a zero (' + zero + '), não passa dele');
  const noChao = principal(4225, Object.assign({ tgChat: '1', formatos: FORMATO_EDITAR, planosExtras: planoMagikarp(t - 13 * 3600e3, { ultimoPreco: zero }) }, compra));
  const avisos = () => noChao.pedidos.filter((q) => /sendMessage/.test(q.url) && /zero a zero/.test(String(q.data)));
  noChao.T.cuidarAnunciosExtras('Vortek77', magikarpAnunciado(t, zero)); noChao.T.cuidarAnunciosExtras('Vortek77', magikarpAnunciado(t + 1, zero));
  igual(mudancasDoMagikarp(noChao).length, 0, 'no zero a zero não desce mais'); igual(avisos().length, 1, 'avisos de que chegou ao zero a zero');
});
caso('7/12 11h59, decisão dela: na principal o Lucario shiny da trilha (custou 3.600) entra na descida; o comando "descida shiny" mostra e muda os dois números', () => {
  const em = Date.now() - 6 * 864e5, t = Date.now();
  const c = principal(5935, { tgChat: '1', compradosPeloBot: { 226693355: em }, comprasPorPokemon: { 226693355: { em, moeda: 'orb', bruto: 3600 } }, comprasPvp: { 226693355: em }, comprasLog: [{ em, nome: 'Lucario shiny Nv 2195 (Q 1,101, P1, IV 115, nota 5,817) por 3.600 Gemas', via: 'shiny caro (automático)', pvp: true, pid: 226693355, custoG: 3600 }] }), T = c.T;
  igual(T.custoShinyDoBot(226693355), 3600, 'custo do shiny da trilha');
  const zero = T.precoParaLiquido(3600), d = T.descidaShiny(226693355, 4399, t - 13 * 3600e3, t);
  igual(d.novo, 4355, '1% abaixo de 4.399'); igual(d.zero, zero, 'zero a zero'); igual(zero, 4017, 'zero a zero de quem custou 3.600 (taxa de 13% até 500 e 10% daí a 5.000)');
  igual(T.descidaShiny(226693355, 4399, t - 3600e3, t).novo, 0, 'uma hora depois de ela mexer no preço: espera');
  igual(T.descidaShiny(226693355, zero, t - 13 * 3600e3, t).noZero, true, 'no zero a zero: para');
  T.tgComando('descida shiny 2 6', {}); igual(JSON.stringify(c.guardado.get('descidaShiny')), JSON.stringify({ pct: 2, horas: 6 }), 'números guardados pelo comando');
  igual(T.descidaShiny(226693355, 4399, t - 7 * 3600e3, t).novo, 4311, '2% depois de 6 h');
  T.tgComando('descida shiny desligar', {}); igual(T.descidaShiny(226693355, 4399, t - 13 * 3600e3, t), null, 'desligada: volta o ok dela a cada degrau');
  contem(T.descidaShinyTexto(), 'descida desligada', 'o texto do comando diz o estado');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  contem(fonte, "const ds = descidaShiny(r.pokemonId, r.preco, pl.ultimaMudanca, agora);", 'a escada da principal usa a mesma função');
  contem(fonte, "const ds = descidaShiny(x.pid, a.preco, x.ultimaMudanca, agora);", 'a escada das extras usa a mesma função');
});

caso('7/12, auditoria D7: "pode pausar" ou "ok, cancela o X" escrito solto não aprova mais a pergunta pendente; "sim", "ok" e "sim pode" continuam aprovando', () => {
  const aprovou = (texto) => { const c = principal(5000, { tgChat: '1' }); let fez = false; c.T.propor('Posso comprar o teste?', () => { fez = true; }); try { c.T.tgComando(texto, {}); } catch (e) { /* o resto do comando não importa aqui */ } return fez; };
  igual(aprovou('pode pausar'), false, '"pode pausar"'); igual(aprovou('ok, cancela o lucario'), false, '"ok, cancela o lucario"'); igual(aprovou('sim mas so amanha'), false, '"sim mas so amanha"');
  igual(aprovou('sim'), true, '"sim"'); igual(aprovou('ok'), true, '"ok"'); igual(aprovou('sim pode'), true, '"sim pode"'); igual(aprovou('pode sim!'), true, '"pode sim!"');
});

caso('7/12, auditoria D6: lista de anúncios da espécie sem resposta do jogo é pedida de novo uma vez e, sem resposta outra vez, chega marcada como "sem resposta" (antes valia como "sem concorrente" e a trilha de shiny comprava sem ver os parecidos)', () => {
  const relogio = { t: Date.now() }, agendados = [], aoJogo = [];
  const c = carregar(path.join(RAIZ, 'pokeidle-monitor.user.js'), { tela: { '#tr-gemas': '5000', '#tr-gold': '10000000', '#tr-nick': 'biafontenelle' }, guardado: {},
    antes: (j) => { j.Date = class extends Date { static now() { return relogio.t; } }; j.setTimeout = (fn) => { agendados.push(fn); return agendados.length; }; j.postMessage = (p) => { if (p && /market\.listar/.test(String(p.texto))) aoJogo.push(p); }; j.CustomEvent = class { constructor(tipo, o) { this.type = tipo; this.detail = o && o.detail; } }; j.document.dispatchEvent = () => true; } });
  const passar = (ms) => { relogio.t += ms; agendados[agendados.length - 1](); };
  let veio = null; c.T.pedirAnuncios({ nome: 'Numel', shiny: true }, (linhas, semResposta) => { veio = { n: linhas.length, semResposta: !!semResposta }; });
  igual(aoJogo.length, 1, 'primeiro pedido ao jogo'); passar(5100);
  igual(aoJogo.length, 2, 'sem resposta em 5 s: pede de novo'); igual(veio, null, 'ainda não devolveu nada'); passar(5100);
  igual(JSON.stringify(veio), JSON.stringify({ n: 0, semResposta: true }), 'sem resposta nas duas: lista vazia marcada como sem resposta');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  contem(fonte, "else if (semResposta) reg.vitrine = { n: 0, min: 0, semResposta: true };", 'na trilha de shiny a falta de resposta barra a compra sozinha, como um parecido mais barato');
  contem(fonte, "const esp = b ? Math.min(semResposta ? b.pessimista : b.esperado, tetoMesmo, tetoConc) : null", 'na compra comum a conta passa a usar a revenda pessimista');
});

/* ---------- 7/12 19h16, Scizor Nv 1351 da CoxinhaFria (#12538069): compra do bot parada na Coleção da extra ---------- */
caso('7/12 19h16, Scizor Nv 1351 da CoxinhaFria (comprado em 2/12 por 20, parado na Coleção desde 5/12 com vaga livre): compra do bot sem anúncio e sem plano sobe quando há vaga, mesmo dias depois; não sobe com as 10 vagas cheias, nem o que ela tirou do Mercado, nem duas vezes no mesmo dia', () => {
  const t = Date.now(), compra = t - 5 * 864e5, desc = 'Scizor Nv 1351 (Q 1,785, P1, IV 126, nota 3,646) por 20 Gemas';
  const base = { tgChat: '1', familiaSorteios: { 2471995: { levou: 'CoxinhaFria', t: compra, desc } }, sorteios: [[compra, 2471995, 5, desc, 'levou a CoxinhaFria (família)', 12538069]] };
  const scizor = { id: 12538069, nome: 'Scizor', level: 1351, nota: 3.646, potencia: 1, quality: 1.785, ivTotal: 126, shiny: false, tm: false };
  const anuncios = (n) => Array.from({ length: n }, (_, i) => ({ id: 100 + i, pid: 9000 + i, preco: 50, moeda: 'orb', f: { nome: 'Tyranitar', level: 1000 } }));
  const comJogo = (guardado) => carregar(path.join(RAIZ, 'pokeidle-monitor.user.js'), { tela: { '#tr-gemas': '5000', '#tr-gold': '10000000', '#tr-nick': 'biafontenelle' }, guardado, antes: (j) => { j.CustomEvent = class { constructor(tipo, o) { this.type = tipo; this.detail = o && o.detail; } }; j.document.dispatchEvent = () => true; } });
  const rodar = (guardado, n) => { const c = comJogo(Object.assign({}, base, guardado)); c.T.v3AnunciarComprasExtras('CoxinhaFria', { em: t, meusEm: t, versao: '1.76', pk: [scizor], an: anuncios(n) }, anuncios(n)); return (c.guardado.get('relatorio') || []).filter((r) => /anúncio automático pedido/.test(String(r[2]))).length; };
  igual(principal(5000, base).T.compraDaExtra(12538069).g, 20, 'o custo sai da medição das compras, sem o sinal de lance e sem a compra confirmada guardada');
  igual(rodar({ v3ExtraAuto: { 12538069: compra + 5 * 60e3 } }, 8), 1, 'com 8 de 10 vagas e a única tentativa feita há 5 dias: pede o anúncio');
  igual(rodar({ v3ExtraAuto: { 12538069: compra + 5 * 60e3 } }, 10), 0, 'com as 10 vagas cheias: espera');
  igual(rodar({ v3ExtraAuto: { 12538069: t - 2 * 3600e3 } }, 8), 0, 'tentativa há 2 horas: só amanhã');
  igual(rodar({ extrasTirados: { 12538069: t - 864e5 } }, 8), 0, 'anúncio que ela mesma tirou do Mercado: não sobe sozinho');
  igual(rodar({}, 8), 1, 'sem tentativa anterior: pede o anúncio');
  const semCompra = comJogo({ tgChat: '1' }); semCompra.T.v3AnunciarComprasExtras('CoxinhaFria', { em: t, meusEm: t, versao: '1.76', pk: [Object.assign({}, scizor, { id: 77956527, nome: 'Sceptile', level: 1300 })], an: [] }, []);
  igual((semCompra.guardado.get('relatorio') || []).filter((r) => /anúncio automático pedido/.test(String(r[2]))).length, 0, 'pokemon sem registro de compra do bot (o Sceptile Nv 1300) não é anunciado sozinho');
});
caso('7/12, busca do mercado pelo Telegram: "p4" pede potência 4 ou mais e "nv 1100 a 1680" dá a faixa de nível (o filtro só tinha P5 e nível mínimo, e a busca do Venusaur de 7/12 16h46 voltou vazia)', () => {
  const aoJogo = [];
  const c = carregar(path.join(RAIZ, 'pokeidle-monitor.user.js'), { tela: { '#tr-gemas': '5000', '#tr-gold': '10000000', '#tr-nick': 'biafontenelle' }, guardado: {},
    antes: (j) => { j.postMessage = (p) => { try { const o = JSON.parse(p.texto); if (o.t === 'market.listar') aoJogo.push(o); } catch (e) { /* outro pedido */ } }; j.CustomEvent = class { constructor(tipo, o) { this.type = tipo; this.detail = o && o.detail; } }; j.document.dispatchEvent = () => true; } });
  c.T.v3ComandoMercado('venusaur p4 nv 1100 a 1680 ate 230');
  const f = aoJogo[aoJogo.length - 1];
  igual(f.busca, 'venusaur', 'nome da busca'); igual(f.potenciaMin, '4', 'potência mínima'); igual(f.nivelMin + ' a ' + f.nivelMax, '1100 a 1680', 'faixa de nível'); igual(f.precoMax, '230', 'preço máximo'); igual(f.soP5, false, 'não é só P5');
  c.T.v3ComandoMercado('gyarados p5 nv 1000 ate 500');
  const g = aoJogo[aoJogo.length - 1];
  igual([g.busca, g.soP5, g.nivelMin, g.nivelMax, g.precoMax].join('|'), 'gyarados|true|1000||500', 'a busca antiga continua igual');
});

caso('7/12 19h18, print dela: duas buscas "mercado" coladas numa mensagem viram uma busca por linha, a segunda 10 s depois (antes a mensagem inteira caía na IA, que respondia "não reconheci")', () => {
  const relogio = { t: Date.now() }, agendados = [], aoJogo = [];
  const c = carregar(path.join(RAIZ, 'pokeidle-monitor.user.js'), { tela: { '#tr-gemas': '5000', '#tr-gold': '10000000', '#tr-nick': 'biafontenelle' }, guardado: { tgChat: '1' },
    antes: (j) => { j.Date = class extends Date { static now() { return relogio.t; } }; j.setTimeout = (fn) => { agendados.push(fn); return agendados.length; }; j.postMessage = (p) => { try { const o = JSON.parse(p.texto); if (o.t === 'market.listar') aoJogo.push(o); } catch (e) { /* outro pedido */ } }; j.CustomEvent = class { constructor(tipo, o) { this.type = tipo; this.detail = o && o.detail; } }; j.document.dispatchEvent = () => true; } });
  /* o bot tem fila própria de temporizadores: adianta o relógio e chama a bomba dessa fila */
  const passar = (ms) => { relogio.t += ms; agendados[agendados.length - 1](); };
  c.T.tgComando('mercado venusaur p5 ate 400\nmercado venusaur nv 1100 ate 150', {});
  passar(100); igual(aoJogo.length, 1, 'a primeira busca sai na hora');
  passar(5000); igual(aoJogo.length, 1, '5 s depois a segunda ainda espera a resposta da primeira');
  passar(5100); igual(aoJogo.map((o) => [o.busca, o.soP5, o.nivelMin, o.precoMax].join('|')).join(' ; '), 'venusaur|true||400 ; venusaur|false|1100|150', 'aos 10 s a segunda busca chega ao jogo');
  igual(c.pedidos.filter((q) => /api\.anthropic/.test(String(q.url))).length, 0, 'nada foi para a IA');
});

/* ---------- ordem de compra dela pelo Telegram ("comprar anuncio N P") ---------- */
const ordemDeCompra = () => {
  const relogio = { t: Date.now() }, agendados = [];
  const c = carregar(path.join(RAIZ, 'pokeidle-monitor.user.js'), { tela: { '#tr-gemas': '10113', '#tr-gold': '260000000', '#tr-nick': 'biafontenelle' }, guardado: { tgChat: '1', tgToken: 'x' },
    antes: (j) => { j.Date = class extends Date { static now() { return relogio.t; } }; j.setTimeout = (fn, ms) => { agendados.push({ fn, em: relogio.t + (ms || 0) }); return agendados.length; }; j.CustomEvent = class { constructor(tipo, o) { this.type = tipo; this.detail = o && o.detail; } }; j.document.dispatchEvent = () => true; } });
  /* roda os temporizadores que venceram, na ordem */
  const passar = (ms) => { relogio.t += ms; for (let i = 0; i < 200; i++) { const k = agendados.findIndex((a) => a.em <= relogio.t); if (k < 0) break; const a = agendados.splice(k, 1)[0]; try { a.fn(); } catch (e) { /* temporizador de outra parte do bot */ } } };
  /* o Telegram responde na hora e a fila do bot manda a mensagem seguinte 1,5 s depois */
  const mensagens = () => { for (let i = 0; i < 20; i++) { const p = c.pedidos.find((q) => /sendMessage/.test(String(q.url)) && !q.respondido); if (!p) break; p.respondido = true; if (p.onload) p.onload({ status: 200, responseText: '{"ok":true,"result":{"message_id":1}}' }); passar(1600); } return c.pedidos.filter((q) => /sendMessage/.test(String(q.url))).map((q) => JSON.parse(q.data).text); };
  const saldo = (gemas) => { c.tela['#tr-gemas'] = String(gemas); c.T.olharSaldo({ gemas, coins: 260000000 }); };
  return { c, relogio, mensagens, passar, saldo };
};
const VENUSAUR_1110 = { id: 230853281, nome: 'Venusaur', level: 1110, quality: 1.478, potencia: 4, ivTotal: 122, nota: 3.721, shiny: false, caughtBy: 'outroTreinador' };
caso('8/12 06h31, print dela: "comprar anuncio 2861316 70" comprou o Venusaur Nv 1110 sem sorteio e sem o evento de compra; o saldo caiu 70. A ordem fecha com "Comprei", sem "O Sniper comprou" e sem o aviso de 3 minutos, e o pokemon chega com o custo de 70', () => {
  const { c, mensagens, passar, saldo } = ordemDeCompra();
  saldo(10113);
  c.T.verNovosNaConta(new Map([[1, { id: 1, nome: 'Blastoise', level: 1735 }]]));
  c.T.tgComando('comprar anuncio 2861316 70', {});
  passar(20e3); saldo(10043);
  const m1 = mensagens().join(' || ');
  contem(m1, '✅ Comprei o anúncio 2861316 por 70 Gemas (a sua ordem de compra)', 'mensagem de desfecho da ordem');
  igual(/O Sniper comprou/.test(m1), false, 'a queda de 70 no saldo não é do Sniper');
  passar(100e3);
  c.T.verNovosNaConta(new Map([[1, { id: 1, nome: 'Blastoise', level: 1735 }], [VENUSAUR_1110.id, VENUSAUR_1110]]));
  passar(120e3);
  const m2 = mensagens().join(' || ');
  igual(/não respondeu em 3 minutos/.test(m2), false, 'aviso de 3 minutos depois de a compra ter entrado');
  igual((c.guardado.get('comprasPorPokemon') || {})[VENUSAUR_1110.id].bruto, 70, 'custo guardado do Venusaur');
  contem(String((c.T.relatorio.find((x) => /chegou d/.test(String(x[2]))) || [])[2]), 'chegou da ordem de compra dela por 70 Gemas', 'registro da chegada');
});
caso('ordem de compra dela: sem queda de saldo e sem resposta do jogo, o aviso de 3 minutos continua saindo; e queda de saldo maior que o teto da ordem não é dela', () => {
  const a = ordemDeCompra();
  a.saldo(10113); a.c.T.tgComando('comprar anuncio 2861316 70', {});
  a.passar(181e3);
  contem(a.mensagens().join(' || '), 'Mandei comprar o anúncio 2861316 e o jogo não respondeu em 3 minutos', 'aviso de 3 minutos');
  const b = ordemDeCompra();
  b.saldo(10113); b.c.T.tgComando('comprar anuncio 2861316 70', {});
  b.passar(20e3); b.saldo(9913);
  igual(/Comprei o anúncio 2861316/.test(b.mensagens().join(' || ')), false, 'queda de 200 Gemas com ordem de até 70');
});

/* ---------- uma vaga, três esperando (8/12 09h23, CoxinhaFria em 10 de 10) ---------- */
const TYRANITAR_P5 = { id: 277225101, nome: 'Tyranitar', level: 1035, nota: 4.415, potencia: 5, quality: 1.166, ivTotal: 100, shiny: false, tm: false };
const CHARIZARD_1301 = { id: 273897374, nome: 'Charizard', level: 1301, nota: 3.701, potencia: 3, quality: 1.573, ivTotal: 149, shiny: false, tm: false };
caso('8/12 09h23, CoxinhaFria: o anúncio do Tyranitar Nv 1035 (custou 300) venceu e abriu UMA vaga; a principal pediu o Tyranitar e o Charizard Nv 1301 (custou 35) parado na Coleção no mesmo segundo, os dois bateram na conta cheia e viraram alertas. 8/12 10h26, decisão dela: com mais de um esperando, sobe primeiro o de maior custo. Sai um pedido por vaga, marcado como automático, e o pedido a caminho segura a vaga nas leituras seguintes', () => {
  const t = Date.now(), d3 = t - 72 * 3600e3, compra = t - 2 * 3600e3;
  const desc = (p, g) => p.nome + ' Nv ' + p.level + ' (Q 1,5, P' + p.potencia + ', IV 149, nota 3,701) por ' + g + ' Gemas';
  const montar = (custoVencido, custoParado) => {
    const guardado = { tgChat: '1', formatos: FORMATO_EDITAR,
      familiaSorteios: { 2956426: { levou: 'CoxinhaFria', t: compra, desc: desc(CHARIZARD_1301, custoParado) }, 2700001: { levou: 'CoxinhaFria', t: d3, desc: desc(TYRANITAR_P5, custoVencido) } },
      sorteios: [[d3, 2700001, 4, desc(TYRANITAR_P5, custoVencido), 'levou a CoxinhaFria (família)', TYRANITAR_P5.id], [compra, 2956426, 4, desc(CHARIZARD_1301, custoParado), 'levou a CoxinhaFria (família)', CHARIZARD_1301.id]],
      planosExtras: { [TYRANITAR_P5.id]: { nick: 'CoxinhaFria', pid: TYRANITAR_P5.id, nome: 'Tyranitar Nv 1035', f: { nome: 'Tyranitar', level: 1035, shiny: false }, pl: null, semBase: true, criado: d3, inicio: d3, ultimaMudanca: d3, ultimoPreco: 451, pedido: null, fixo: false, seguraAte: 0, expira: t - 60e3, relistes: 0 } } };
    const c = carregar(path.join(RAIZ, 'pokeidle-monitor.user.js'), { tela: { '#tr-gemas': '10000', '#tr-gold': '10000000', '#tr-nick': 'biafontenelle' }, guardado, antes: (j) => { j.CustomEvent = class { constructor(tipo, o) { this.type = tipo; this.detail = o && o.detail; } }; j.document.dispatchEvent = () => true; } });
    const outros = (n) => Array.from({ length: n }, (x, i) => ({ id: 900 + i, pid: 5000 + i, preco: 60, moeda: 'gold', f: { nome: 'Dragonite', level: 850 } }));
    const estado = (n) => ({ em: t, meusEm: t, versao: '1.76', pk: [TYRANITAR_P5, CHARIZARD_1301], an: outros(n) });
    return { c, estado, outros, relistes: () => (c.guardado.get('quadroExtras') || { sinais: [] }).sinais.filter((s) => s.k === 'cmd' && s.a === 'anunciar' && s.pid === TYRANITAR_P5.id), parada: () => (c.guardado.get('relatorio') || []).filter((r) => /Charizard Nv 1301/.test(String(r[1])) && /anúncio automático pedido/.test(String(r[2]))).length };
  };
  const a = montar(300, 35);
  igual(a.c.T.compraDaExtra(CHARIZARD_1301.id).g, 35, 'o Charizard é compra do bot (35 Gemas)');
  igual(a.c.T.quemSobeNaVaga('CoxinhaFria', a.estado(9), a.outros(9), t).espera.map((f) => f.pid + ':' + f.custo).join(' '), TYRANITAR_P5.id + ':300 ' + CHARIZARD_1301.id + ':35', 'ordem de quem espera: do maior custo para o menor');
  a.c.T.cuidarAnunciosExtras('CoxinhaFria', a.estado(9));
  igual(a.relistes().length, 1, 'com uma vaga, o Tyranitar de 300 é pedido'); igual(a.parada(), 0, 'e o Charizard de 35 espera');
  igual(a.relistes()[0].auto, 1, 'o pedido vai marcado como automático'); igual(a.relistes()[0].p, 428, 'um degrau abaixo de 451');
  a.c.T.cuidarAnunciosExtras('CoxinhaFria', a.estado(9)); a.c.T.cuidarAnunciosExtras('CoxinhaFria', a.estado(9));
  igual(a.relistes().length, 1, 'pedido repetido com o primeiro ainda a caminho'); igual(a.parada(), 0, 'nas leituras seguintes, com o pedido a caminho e a extra ainda em 9 de 10, o Charizard continua esperando');
  if (a.c.pedidos.some((q) => /sendMessage/.test(String(q.url || '')) && /Tyranitar|Charizard/.test(String(q.data || '')))) throw new Error('mandou mensagem no Telegram');
  const b = montar(300, 35); b.c.T.cuidarAnunciosExtras('CoxinhaFria', b.estado(8));
  igual(b.relistes().length + b.parada(), 2, 'com duas vagas, sobem os dois');
  const inv = montar(15, 300); inv.c.T.cuidarAnunciosExtras('CoxinhaFria', inv.estado(9));
  igual(inv.parada(), 1, 'se a compra parada é a de maior custo (300 contra 15), a vaga é dela'); igual(inv.relistes().length, 0, 'e o anúncio vencido de 15 espera');
  const cheia = montar(300, 35); cheia.c.T.cuidarAnunciosExtras('CoxinhaFria', cheia.estado(10));
  igual(cheia.relistes().length + cheia.parada(), 0, 'com 10 de 10, ninguém é pedido');
});
caso('8/12 10h32 e 11h32, CoxinhaFria: a aba da extra recarregou e publicou o estado antes de ler os anúncios (meusEm 0, lista vazia); a principal leu 10 vagas livres, mandou anunciar o Charizard Nv 1301 e o Tyranitar Nv 1035 com a conta em 10 de 10 (dois alertas por vez) e apagou os planos da escada dos anúncios abertos. Estado sem os anúncios lidos não pede anúncio nem apaga plano: vale a última lista lida', () => {
  const t = Date.now(), d3 = t - 72 * 3600e3, h1 = t - 3600e3;
  const plano = (p, extra) => Object.assign({ nick: 'CoxinhaFria', pid: p.id, nome: p.nome + ' Nv ' + p.level, f: { nome: p.nome, level: p.level, shiny: false }, pl: null, semBase: true, criado: d3, inicio: d3, ultimaMudanca: d3, ultimoPreco: 60, pedido: null, fixo: false, seguraAte: 0, expira: 0, relistes: 2 }, extra);
  const DRAGONITE = { id: 9784046, nome: 'Dragonite', level: 858 };
  const montar = () => {
    const guardado = { tgChat: '1', formatos: FORMATO_EDITAR,
      planosExtras: { [DRAGONITE.id]: plano(DRAGONITE, { fixo: true }), [CHARIZARD_1301.id]: plano(CHARIZARD_1301, { ultimoPreco: 81, pedido: { p: 81, em: h1, criar: true }, repetiuCriar: 0 }), [TYRANITAR_P5.id]: plano(TYRANITAR_P5, { ultimoPreco: 428, pedido: { p: 428, em: h1, criar: true }, repetiuCriar: 0 }) } };
    const c = carregar(path.join(RAIZ, 'pokeidle-monitor.user.js'), { tela: { '#tr-gemas': '10000', '#tr-gold': '10000000', '#tr-nick': 'biafontenelle' }, guardado, antes: (j) => { j.CustomEvent = class { constructor(tipo, o) { this.type = tipo; this.detail = o && o.detail; } }; j.document.dispatchEvent = () => true; } });
    const dez = [{ id: 2884382, pid: DRAGONITE.id, preco: 60, moeda: 'orb', criado: d3, f: { nome: 'Dragonite', level: 858 } }].concat(Array.from({ length: 9 }, (x, i) => ({ id: 900 + i, pid: 5000 + i, preco: 60, moeda: 'gold', f: { nome: 'Scizor', level: 1351 } })));
    const texto = (em, meusEm, an) => 'PokeIdle conta extra 1.76 | CoxinhaFria\nDADOS ' + JSON.stringify({ v: 1, nick: 'CoxinhaFria', em, versao: '1.76', meusEm, pk: [TYRANITAR_P5, CHARIZARD_1301], an }) + '\n';
    const pedidos = () => (c.guardado.get('quadroExtras') || { sinais: [] }).sinais.filter((s) => s.k === 'cmd' && s.a === 'anunciar');
    return { c, dez, texto, pedidos };
  };
  const a = montar();
  a.c.T.lerDadosDaExtra('CoxinhaFria', a.texto(t - 75e3, t - 80e3, a.dez));
  igual(a.pedidos().length, 0, 'com 10 de 10 lidos, ninguém é pedido');
  const d = a.c.T.lerDadosDaExtra('CoxinhaFria', a.texto(t, 0, []));
  igual(a.pedidos().length, 0, 'pedidos de anunciar depois do estado sem os anúncios lidos');
  igual(d.an.length, 10, 'vale a última lista lida'); igual(d.meusEm, t - 80e3, 'com a hora em que ela foi lida');
  const planos = a.c.guardado.get('planosExtras');
  igual(!!planos[DRAGONITE.id] && planos[DRAGONITE.id].fixo === true && planos[DRAGONITE.id].relistes === 2, true, 'o plano do anúncio aberto continua, com o preço fixo e a contagem de voltas');
  igual(a.c.T.quemSobeNaVaga('CoxinhaFria', d, d.an, t).vagas, 0, 'vagas livres com a conta em 10 de 10');
  if (a.c.pedidos.some((q) => /sendMessage/.test(String(q.url || '')) && /Tyranitar|Charizard/.test(String(q.data || '')))) throw new Error('mandou mensagem no Telegram');
  const b = montar();
  const d0 = b.c.T.lerDadosDaExtra('CoxinhaFria', b.texto(t, 0, []));
  igual(b.pedidos().length, 0, 'primeiro estado que a principal lê, sem os anúncios: nenhum pedido');
  igual(Object.keys(b.c.guardado.get('planosExtras')).length, 3, 'e nenhum plano apagado');
  igual(b.c.T.quemSobeNaVaga('CoxinhaFria', d0, d0.an, t).vagas, 0, 'sem lista lida não há vaga a decidir');
  b.c.T.lerDadosDaExtra('CoxinhaFria', b.texto(t + 15e3, t + 14e3, b.dez.slice(0, 9)));
  igual(b.pedidos().map((s) => s.pid).join(' '), String(TYRANITAR_P5.id), 'quando a lista é lida com uma vaga de verdade, sobe o de maior custo');
});
caso('8/12 12h40, Tyranitar Nv 1035 da CoxinhaFria: com as três repetições gastas, a vaga abriu, o bot avisou "pedi o anúncio 4 vezes e ele não entrou" e, no mesmo segundo, anunciou o Tyranitar por outro caminho a 463 (a escada estava em 428). Depois desse aviso o pokemon espera o comando dela: nenhum pedido de anunciar sai', () => {
  const t = Date.now(), d3 = t - 72 * 3600e3, h1 = t - 3600e3;
  const desc = TYRANITAR_P5.nome + ' Nv ' + TYRANITAR_P5.level + ' (Q 1,5, P5, IV 149, nota 3,701) por 300 Gemas';
  const guardado = { tgChat: '1', formatos: FORMATO_EDITAR,
    familiaSorteios: { 2700001: { levou: 'CoxinhaFria', t: d3, desc } }, sorteios: [[d3, 2700001, 4, desc, 'levou a CoxinhaFria (família)', TYRANITAR_P5.id]],
    planosExtras: { [TYRANITAR_P5.id]: { nick: 'CoxinhaFria', pid: TYRANITAR_P5.id, nome: 'Tyranitar Nv 1035', f: { nome: 'Tyranitar', level: 1035, shiny: false }, pl: null, semBase: true, criado: h1, inicio: d3, ultimaMudanca: h1, ultimoPreco: 428, pedido: { p: 428, em: h1, criar: true }, repetiuCriar: 3, fixo: false, seguraAte: 0, expira: 0, relistes: 1 } } };
  const c = carregar(path.join(RAIZ, 'pokeidle-monitor.user.js'), { tela: { '#tr-gemas': '10000', '#tr-gold': '10000000', '#tr-nick': 'biafontenelle' }, guardado, antes: (j) => { j.CustomEvent = class { constructor(tipo, o) { this.type = tipo; this.detail = o && o.detail; } }; j.document.dispatchEvent = () => true; } });
  const nove = Array.from({ length: 9 }, (x, i) => ({ id: 900 + i, pid: 5000 + i, preco: 60, moeda: 'gold', f: { nome: 'Dragonite', level: 850 } }));
  const estado = { em: t, meusEm: t, versao: '1.76', pk: [TYRANITAR_P5], an: nove };
  igual(c.T.compraDaExtra(TYRANITAR_P5.id).g, 300, 'o Tyranitar é compra do bot (300 Gemas)');
  c.T.cuidarAnunciosExtras('CoxinhaFria', estado); c.T.cuidarAnunciosExtras('CoxinhaFria', estado);
  const pedidos = (c.guardado.get('quadroExtras') || { sinais: [] }).sinais.filter((s) => s.k === 'cmd' && s.a === 'anunciar');
  igual(pedidos.length, 0, 'pedidos de anunciar depois do aviso de 4 tentativas');
  igual(!!(c.guardado.get('extrasTirados') || {})[TYRANITAR_P5.id], true, 'fica marcado como esperando o comando dela');
  igual((c.guardado.get('falhas24') || []).filter((f) => /Pedi o anúncio 4 vezes/.test(JSON.stringify(f))).length, 1, 'o aviso sai uma vez');
});
caso('8/12 20h15, pedido dela: pôr na fila o Charizard Nv 1301 e o Hitmonchan da CoxinhaFria, parados na Coleção com a conta em 10 de 10. O "anunciar" dela com a extra cheia não pede nada ao jogo: o pokemon entra na fila com o preço do comando e sobe quando abrir vaga, primeiro o de maior custo', () => {
  const t = Date.now(), d3 = t - 72 * 3600e3, HITMONCHAN = { id: 295134871, nome: 'Taekwondo Hitmonchan', level: 100, nota: 4.042, potencia: 4, quality: 1.793, ivTotal: 108, shiny: false, tm: false };
  const desc = (p, g) => p.nome + ' Nv ' + p.level + ' (Q 1,5, P' + p.potencia + ', IV 100, nota 3,701) por ' + g + ' Gemas';
  const guardado = { tgChat: '1', formatos: FORMATO_EDITAR,
    familiaSorteios: { 2700001: { levou: 'CoxinhaFria', t: d3, desc: desc(CHARIZARD_1301, 35) }, 2700002: { levou: 'CoxinhaFria', t: d3, desc: desc(HITMONCHAN, 10) } },
    sorteios: [[d3, 2700001, 4, desc(CHARIZARD_1301, 35), 'levou a CoxinhaFria (família)', CHARIZARD_1301.id], [d3, 2700002, 4, desc(HITMONCHAN, 10), 'levou a CoxinhaFria (família)', HITMONCHAN.id]],
    extrasTirados: { [HITMONCHAN.id]: t - 3600e3 }, v3ExtraAuto: { [CHARIZARD_1301.id]: t - 3600e3 } };
  const c = carregar(path.join(RAIZ, 'pokeidle-monitor.user.js'), { tela: { '#tr-gemas': '10000', '#tr-gold': '10000000', '#tr-nick': 'biafontenelle' }, guardado, antes: (j) => { j.CustomEvent = class { constructor(tipo, o) { this.type = tipo; this.detail = o && o.detail; } }; j.document.dispatchEvent = () => true; } });
  const dez = Array.from({ length: 10 }, (x, i) => ({ id: 900 + i, pid: 5000 + i, preco: 60, moeda: 'gold', f: { nome: 'Dragonite', level: 850 } }));
  const texto = (em, an) => 'PokeIdle conta extra 1.78 | CoxinhaFria\nDADOS ' + JSON.stringify({ v: 1, nick: 'CoxinhaFria', em, versao: '1.78', meusEm: em - 5e3, pk: [CHARIZARD_1301, HITMONCHAN], an }) + '\n';
  const pedidos = () => (c.guardado.get('quadroExtras') || { sinais: [] }).sinais.filter((s) => s.k === 'cmd' && s.a === 'anunciar');
  const msgs = () => c.pedidos.filter((q) => /sendMessage/.test(String(q.url))).map((q) => JSON.parse(q.data).text).join(' || ');
  c.T.lerDadosDaExtra('CoxinhaFria', texto(t, dez));
  igual(c.T.quemSobeNaVaga('CoxinhaFria', c.guardado.get('extrasDados').CoxinhaFria, dez, t).espera.length, 0, 'antes do comando nenhum dos dois está na fila (um tirado do Mercado, o outro com pedido automático de menos de 24 h)');
  c.T.tgComando('coxinha anunciar #273897374 81', {});
  c.T.tgComando('coxinha anunciar #295134871 48', {});
  igual(pedidos().length, 0, 'pedidos ao jogo com a conta em 10 de 10');
  contem(msgs(), 'O Charizard Nv 1301 (#273897374) entrou na fila a 81 Gemas e sobe sozinho quando abrir vaga', 'resposta ao comando');
  const depois = t + 4 * 60e3;
  const d1 = c.T.lerDadosDaExtra('CoxinhaFria', texto(depois, dez));
  igual(pedidos().length, 0, 'com a conta ainda cheia, nenhum pedido');
  igual(c.T.quemSobeNaVaga('CoxinhaFria', d1, dez, depois).espera.map((f) => f.pid + ':' + f.custo).join(' '), '273897374:35 295134871:10', 'os dois na fila, o de maior custo na frente');
  c.T.lerDadosDaExtra('CoxinhaFria', texto(depois + 60e3, dez.slice(0, 9)));
  igual(pedidos().map((s) => s.pid + ' a ' + s.p + (s.auto ? ' auto' : '')).join(' | '), '273897374 a 81 auto', 'abriu uma vaga: sobe o Charizard, pelo preço do comando');
});
const extraCheia = (anuncios) => {
  const e = extra(2353); const { X } = e;
  X.S.nick = 'CoxinhaFria'; X.S.gold = 165000000; X.S.pk = new Map([[TYRANITAR_P5.id, TYRANITAR_P5]]);
  X.S.meus = Array.from({ length: anuncios }, (x, i) => ({ id: 900 + i, pokemonId: 5000 + i, preco: 60, moeda: 'orb' }));
  return e;
};
caso('8/12 09h23 e 09h44, CoxinhaFria em 10 de 10: pedido automático de anunciar com a conta cheia não vai ao jogo e não vira alerta (só o registro); o mesmo pedido digitado por ela recebe uma linha de resposta; e a rede do anúncio vencido não avisa enquanto não há vaga', () => {
  const a = extraCheia(10);
  a.X.receberSinal({ n: 1, k: 'cmd', c: 'CoxinhaFria', a: 'anunciar', pid: TYRANITAR_P5.id, p: 428, d: 3, auto: 1, q: Date.now() });
  contem(a.X.M.sinais[a.X.M.sinais.length - 1][7], 'sem vaga de anúncio (10 de 10)', 'resultado do pedido automático');
  igual(a.avisos.length, 0, 'alertas do pedido automático com a conta cheia');
  a.X.receberSinal({ n: 2, k: 'cmd', c: 'CoxinhaFria', a: 'anunciar', pid: TYRANITAR_P5.id, p: 428, d: 3, q: Date.now() });
  igual(a.avisos.length, 1, 'resposta ao pedido digitado por ela'); contem(a.avisos[0].texto, 'está com 10 de 10 anúncios', 'texto da resposta');
  const b = extraCheia(10);
  b.X.M.vencidos = [{ pid: TYRANITAR_P5.id, nome: 'Tyranitar Nv 1035 (P5, Q 1,166, nota 4,415)', preco: 451, em: Date.now() - 20 * 60e3 }];
  b.X.vencidosParados();
  igual(b.avisos.length, 0, 'aviso de anúncio vencido com a conta cheia'); igual(b.X.M.vencidos.length, 1, 'o vencido continua na lista, esperando a vaga');
  const d = extraCheia(9);
  d.X.M.vencidos = [{ pid: TYRANITAR_P5.id, nome: 'Tyranitar Nv 1035 (P5, Q 1,166, nota 4,415)', preco: 451, em: Date.now() - 20 * 60e3 }];
  d.X.vencidosParados();
  igual(d.avisos.length, 1, 'com vaga aberta há mais de 10 minutos e o pokemon ainda parado, o aviso continua saindo'); contem(d.avisos[0].texto, 'venceu a 451 Gemas e ele continua fora do Mercado', 'texto do aviso');
});
caso('8/12 10h26, decisão dela: a extra não tem mais fila própria de anúncio. Compra que chega com vaga livre mas com outro pokemon esperando vaga (o Tyranitar de anúncio vencido) não pega a vaga: avisa uma vez que espera e deixa a principal decidir; sem ninguém esperando, anuncia na hora como antes', () => {
  const gardevoir = { id: 136624482, nome: 'Gardevoir', level: 754, nota: 3.72, potencia: 3, quality: 1.8, ivTotal: 109, shiny: false };
  const chegar = (vencidos) => {
    const e = extraCheia(9); const { X } = e;
    X.S.pk.set(gardevoir.id, gardevoir); X.M.vencidos = vencidos;
    const pc = { t: Date.now(), pid: gardevoir.id, nome: 'Gardevoir Nv 754', preco: 15, custoG: 15, txt: '15 Gemas' }, linha = [Date.now(), 1, 'lance', 2949650, 'gemas25', 0, null, '', '', 'Gardevoir Nv 754'];
    X.M.pendCompras = [pc]; X.anunciarNaHora({ pid: gardevoir.id, esp: 60, co: 66 }, 'Gardevoir Nv 754', pc, linha, 0);
    return { e, linha };
  };
  const a = chegar([{ pid: TYRANITAR_P5.id, nome: 'Tyranitar Nv 1035', preco: 451, em: Date.now() - 60e3 }]);
  igual(a.linha[7], 'esperando vaga de anúncio', 'com o Tyranitar esperando, a compra nova não pega a vaga');
  igual(a.e.avisos.length, 1, 'uma mensagem só'); contem(a.e.avisos[0].texto, 'comprou Gardevoir Nv 754', 'a mensagem da compra'); contem(a.e.avisos[0].texto, 'espera vaga de anúncio (1 esperando): sobe primeiro o de maior custo', 'diz que espera a vaga');
  const b = chegar([]);
  igual(b.linha[7], '', 'sem ninguém esperando e com vaga, segue para o anúncio na hora'); igual(b.e.avisos.length, 0, 'sem mensagem de espera');
});
caso('8/12, rede da compra que espera vaga na extra (entra no lugar da fila apagada): calada nas primeiras 24 h e enquanto a conta está cheia; com mais de 24 h, vaga livre e o pokemon ainda na Coleção, avisa uma vez com o comando; se ele já saiu da Coleção, some sem aviso', () => {
  const gardevoir = { id: 136624482, nome: 'Gardevoir', level: 754, nota: 3.72, potencia: 3, quality: 1.8, ivTotal: 109, shiny: false };
  const rodar = (anuncios, horas, naColecao, vagaHaMin) => { const e = extraCheia(anuncios); if (naColecao) e.X.S.pk.set(gardevoir.id, gardevoir); e.X.M.pendCompras = [{ t: Date.now() - horas * 3600e3, pid: gardevoir.id, nome: 'Gardevoir Nv 754', preco: 15, custoG: 15, txt: '15 Gemas', avisouFila: true }]; if (vagaHaMin) e.X.M.vagaDesde = Date.now() - vagaHaMin * 60e3; e.X.comprasSemAnuncio(); return e; };
  let e = rodar(9, 2, true); igual(e.avisos.length, 0, 'com 2 horas de espera: calada'); igual(e.X.M.pendCompras.length, 1, 'continua esperando');
  e = rodar(10, 30, true); igual(e.avisos.length, 0, 'com 30 horas e a conta cheia: calada'); igual(e.X.M.pendCompras.length, 1, 'continua esperando com a conta cheia');
  /* editado em 10/12 10h45: o aviso saía no instante em que a vaga abria, antes de a fila da principal ocupá-la (print dela: Charizard Nv 1318 da CapivaraZen avisado quando o Snover vendeu, com o Tyranitar da fila subindo no mesmo minuto). Agora só com a vaga livre há 10 minutos. */
  e = rodar(9, 30, true); igual(e.avisos.length, 0, 'com 30 horas e a vaga recém-aberta: calada, a fila ainda vai subir'); igual(e.X.M.pendCompras.length, 1, 'continua esperando');
  e = rodar(9, 30, true, 11); igual(e.avisos.length, 1, 'com 30 horas, vaga livre há 11 minutos e ainda na Coleção: avisa'); contem(e.avisos[0].texto, 'coxinhafria anunciar #136624482 PREÇO', 'o aviso leva o comando'); igual(e.X.M.pendCompras.length, 0, 'e avisa uma vez só');
  e = rodar(9, 30, false, 11); igual(e.avisos.length, 0, 'já saiu da Coleção: sem aviso'); igual(e.X.M.pendCompras.length, 0, 'sai da lista');
});

/* ---------- lives: o Secret Lure virou Shiny Boost (8/12, print dela) ---------- */
caso('8/12 10h36, print dela (Shiny Boost da Twitch apagado em dia de Passe): desde 5/12 o prêmio se chama "Bônus de +15% Shiny Boost" e o script ainda procurava "Lure"; as ordens da véspera do Passe falharam em 5, 6 e 7/12 ("nenhum canal tem pacotes de Lure"). O nome novo é reconhecido com os pacotes de horas, e "resgatar shiny 3h" vale como ordem', () => {
  const L = require(path.join(RAIZ, 'pokeidle-lives.user.js'));
  const premios = [{ title: 'Bônus +15% XP PokeIdle', cost: 300 }, { title: 'Bônus de +15% Capture Boost', cost: 500 }, { title: 'Bônus de +15% Shiny Boost', cost: 1000 }, { title: 'Bônus de +15% Shiny Boost (3h)', cost: 3000 }, { title: 'Bônus de +15% Shiny Boost (5h)', cost: 5000 }, { title: 'Bônus de +15% Shiny Boost (10h)', cost: 10000 }];
  const t = L.tiposDePremios(premios, 300);
  igual(t.lure.map((x) => x.h + ':' + x.custo).sort().join(' '), '10:10000 1:1000 3:3000 5:5000', 'pacotes de Shiny Boost lidos do menu do canal');
  igual(t.captura.length, 1, 'o Capture Boost continua sendo lido'); igual(t.captura.some((x) => x.custo === 1000), false, 'Shiny Boost não é contado como Capture');
  igual(L.tiposDePremios([{ title: 'Bônus de +15% Secret Lure (10h)', cost: 10000 }], 300).lure.length, 1, 'o nome antigo ainda é aceito');
  igual(L.lerOrdemTexto('resgatar shiny 3h', Date.now()).tipo, 'lure', '"resgatar shiny 3h" vira ordem do mesmo bônus');
  igual(L.lerOrdemTexto('resgatar shiny boost 5h', Date.now()).tipo, 'lure', '"resgatar shiny boost 5h" também');
  igual(L.lerOrdemTexto('resgatar lure 3h', Date.now()).tipo, 'lure', 'o comando antigo continua valendo');
});

/* ---------- "ativo" e "hunt" pelo Telegram (8/12 10h39, prints dela) ---------- */
const jogoDaCaca = (pokemons) => {
  const relogio = { t: Date.now() }, agendados = [], aoJogo = [], ouvintes = {};
  const welcome = { t: 'welcome', hunts: [{ slug: 'pupitar', nome: 'Pupitar', nivel: 380, area: 'mapa', especies: [{ pokeId: 247, pontos: 1 }] }, { slug: 'mudkip_hoenn', nome: 'Mudkip', nivel: 500, area: 'mapa', especies: [{ pokeId: 258, pontos: 1 }] }],
    estado: { cheio: true, nick: 'biafontenelle', level: 1754, huntSlug: 'pupitar', activeId: 111216250, pokemons } };
  const c = carregar(path.join(RAIZ, 'pokeidle-monitor.user.js'), { tela: { '#tr-gemas': '10000', '#tr-gold': '10000000', '#tr-nick': 'biafontenelle', '#tr-level': '1754' }, guardado: { tgChat: '1' },
    antes: (j) => { j.Date = class extends Date { static now() { return relogio.t; } }; j.setTimeout = (fn, ms) => { agendados.push({ fn, em: relogio.t + (ms || 0) }); return agendados.length; };
      j.CustomEvent = class { constructor(tipo, o) { this.type = tipo; this.detail = o && o.detail; } };
      j.document.addEventListener = (tipo, fn) => { ouvintes[tipo] = fn; };
      /* a ponte: devolve o último retrato completo da conta e anota o que o bot pede ao jogo */
      j.document.dispatchEvent = (ev) => { let o = null; try { o = JSON.parse(ev.detail); } catch (e) { return true; }
        if (o.pedir === 'tipos' && ouvintes['pokeidle-ponte-tipos']) ouvintes['pokeidle-ponte-tipos']({ detail: JSON.stringify({ pedido: o.nonce, tipos: { welcome: { recente: JSON.stringify(welcome), ultima: relogio.t - 3600e3 } } }) });
        else if (o.texto) { try { aoJogo.push(JSON.parse(o.texto)); } catch (e) { /* outro pedido */ } }
        return true; }; } });
  const passar = (ms) => { relogio.t += ms; for (let i = 0; i < 300; i++) { const k = agendados.findIndex((a) => a.em <= relogio.t); if (k < 0) break; const a = agendados.splice(k, 1)[0]; try { a.fn(); } catch (e) { /* temporizador de outra parte do bot */ } } };
  const mensagens = () => { for (let i = 0; i < 20; i++) { const p = c.pedidos.find((q) => /sendMessage/.test(String(q.url)) && !q.respondido); if (!p) break; p.respondido = true; if (p.onload) p.onload({ status: 200, responseText: '{"ok":true,"result":{"message_id":1}}' }); passar(1600); } return c.pedidos.filter((q) => /sendMessage/.test(String(q.url))).map((q) => JSON.parse(q.data).text).join(' || '); };
  const pedidos = (tipo) => aoJogo.filter((o) => o.t === tipo);
  return { c, passar, mensagens, pedidos, ativo: (id) => c.T.entrada(JSON.stringify({ t: 'estado', estado: { activeId: id, servidorAgora: relogio.t } })), hunt: (slug) => c.T.entrada('{"t":"campo.init","slug":"' + slug + '","seq":1}') };
};
caso('8/12 13h55, print dela: "biafontenelle / DedeyCast: 250 gemas nele", sem o anúncio. A primeira mensagem de um comprador novo chega só com o número do anúncio; a principal pede a lista de conversas na hora e o aviso sai com o pokemon e o preço, como nas extras (anúncio do teste: um Snorlax a 253; o da conversa real não ficou guardado)', () => {
  const j = jogoDaCaca([{ id: 111216250, speciesId: 9, nome: 'Blastoise', level: 1753, slot: 0 }]), t = Date.now();
  const anuncio = { id: 2990001, pokemonId: 301234567, preco: 253, moeda: 'orb', vendedor: 'biafontenelle', ficha: { nome: 'Snorlax', level: 1258, quality: 1.045, potencia: 5, ivTotal: 96, nota: 4.105 } };
  j.c.T.comercioEvento(JSON.stringify({ t: 'comercio', msg: { conversaId: 71343, de: 'DedeyCast', texto: '250 gemas nele', ts: t, anuncioId: 2990001 } }));
  igual(j.pedidos('comercio.info').length, 1, 'pedidos da lista de conversas logo que a mensagem chega sem anúncio conhecido');
  j.c.T.comercioEvento(JSON.stringify({ t: 'comercio', lista: [{ id: 71343, anuncioId: 2990001, anuncio, outro: { nick: 'DedeyCast' }, ultima: { texto: '250 gemas nele', ts: t, minha: false } }] }));
  j.passar(61e3);
  const m = j.mensagens();
  contem(m, '💬 biafontenelle · Snorlax Nv 1258 · anúncio 253', 'aviso com o pokemon e o preço do anúncio');
  contem(m, 'DedeyCast:\n"250 gemas nele"', 'texto do comprador em linha própria');
  igual((m.match(/250 gemas nele/g) || []).length, 1, 'um aviso só');
  igual((j.c.guardado.get('negociacoes') || {})[71343].anuncio.id, 2990001, 'a negociação guardada fica com o anúncio');
  const k = jogoDaCaca([{ id: 111216250, speciesId: 9, nome: 'Blastoise', level: 1753, slot: 0 }]);
  k.c.T.comercioEvento(JSON.stringify({ t: 'comercio', msg: { conversaId: 71344, de: 'DedeyCast', texto: '250 gemas nele', ts: t, anuncioId: 2990001 } }));
  k.passar(61e3);
  contem(k.mensagens(), '💬 biafontenelle\nDedeyCast:\n"250 gemas nele"', 'se o jogo não manda a lista, o aviso sai do mesmo jeito, sem inventar anúncio');
});
caso('9/12 08h16, print dela: o painel dizia "1 anúncio, 253" na principal com 3 abertos havia uma hora (Snorlax a 253 e dois Charizard anunciados às 07h12, a 193 e 185). A escada de preços roda no mesmo compasso de 5 minutos do painel e apaga a lista de anúncios antes de pedir outra; o painel via a lista vazia e ficava com a conta antiga. Agora a conta do painel é refeita quando o jogo manda a lista', () => {
  const j = jogoDaCaca([{ id: 111216250, speciesId: 9, nome: 'Blastoise', level: 1796, slot: 0 }]);
  const an = (id, pid, nome, level, preco) => ({ id, pokemonId: pid, tipo: 'pokemon', estado: 'aberto', preco, moeda: 'orb', qtd: 1, ficha: { nome, level } });
  const snorlax = an(2990001, 87970085, 'Snorlax', 1258, 253), meus = (linhas) => { j.passar(3000); j.c.T.receber(JSON.stringify({ t: 'market', aba: 'meus', linhas })); };
  const principal = () => { const c = j.c.T.v3Painel().contas[0]; return c.anuncios + ' anúncio(s), ' + c.valor; };
  meus([snorlax]);
  igual(principal(), '1 anúncio(s), 253', 'só o Snorlax aberto');
  meus([snorlax, an(3035326, 400000001, 'Charizard', 2115, 193), an(3057878, 400000002, 'Charizard', 2131, 185)]);
  j.c.T.tgComando('relatório', {});
  igual(principal(), '3 anúncio(s), 631', 'com a lista apagada para pedir outra (a escada e o relatório fazem isso), o painel mostra a última lista que o jogo mandou');
  meus([snorlax, an(3035326, 400000001, 'Charizard', 2115, 193), { id: 2990009, tipo: 'pokemon', estado: 'vendido', preco: 71, moeda: 'orb', ficha: { nome: 'Chimchar', level: 20 } }, { id: 2990010, tipo: 'pokemon', estado: 'aberto', preco: 150000000, moeda: 'gold', ficha: { nome: 'Lucario', level: 1020 } }]);
  igual(principal(), '2 anúncio(s), 446', 'anúncio vendido sai da conta e anúncio em Coins não entra no valor em Gemas');
});
const BLASTOISE = { id: 111216250, speciesId: 9, nome: 'Blastoise', level: 1753, slot: 0 }, VENUSAUR_FORA = { id: 230853281, speciesId: 3, nome: 'Venusaur', level: 1110, slot: null };
caso('8/12 10h39, prints dela: "ativo venusaur" e "hunt mudkip" no mesmo bloco, com o Venusaur já no time mas fora do último retrato completo da conta. Antes: "não achei no time" e a Mudkip pedida com o Blastoise. Agora o bloco vira um pedido só: o Venusaur é pedido ao jogo mesmo assim, e a hunt só é pedida depois de ele estar em campo', () => {
  const j = jogoDaCaca([BLASTOISE, VENUSAUR_FORA]);
  igual(j.c.T.juntarAtivoEHunt(['ativo venusaur', 'hunt mudkip']).join(' | '), 'ativo venusaur hunt mudkip', 'as duas linhas viram um pedido');
  igual(j.c.T.juntarAtivoEHunt(['hunt mudkip', 'ativo venusaur', 'mercado venusaur p4']).length, 3, 'outra ordem ou outro comando não se juntam');
  j.c.T.tgComando('ativo venusaur\nhunt mudkip', {});
  j.passar(100); j.passar(7000);
  igual(j.pedidos('team.active').map((o) => o.pokemonId).join(','), '230853281', 'o Venusaur é pedido ao jogo, mesmo fora do time no retrato antigo');
  igual(j.pedidos('hunt.select').length, 0, 'a hunt ainda não foi pedida');
  igual(/Não achei/.test(j.mensagens()), false, 'sem "não achei no time"');
  j.ativo(230853281); j.passar(13000); j.passar(8000);
  igual(j.pedidos('hunt.select').map((o) => o.slug).join(','), 'mudkip_hoenn', 'com o Venusaur em campo, a Mudkip é pedida');
  j.hunt('mudkip_hoenn'); j.passar(21000);
  contem(j.mensagens(), '✅ O Venusaur está lutando na hunt Mudkip Nv 500.', 'mensagem final');
});
caso('8/12, "ativo venusaur hunt mudkip" quando o jogo não põe o Venusaur em campo (ele não está no time): a hunt não é trocada e sai um aviso só, depois de 3 tentativas', () => {
  const j = jogoDaCaca([BLASTOISE, VENUSAUR_FORA]);
  j.c.T.tgComando('ativo venusaur hunt mudkip', {});
  for (let i = 0; i < 12; i++) j.passar(7000);
  igual(j.pedidos('team.active').length, 3, 'tentativas de pôr o Venusaur'); igual(j.pedidos('hunt.select').length, 0, 'a Mudkip nunca é pedida com o Blastoise em campo');
  contem(j.mensagens(), 'O jogo não pôs o Venusaur para lutar em 3 tentativas, então não troquei para a hunt Mudkip', 'aviso');
});
caso('8/12 10h39, "hunt mudkip" recusada pelo jogo no meio do combate: o bot pede de novo (até 3 vezes) em vez de avisar na primeira; confirmada na segunda, sai só o "Caçando"', () => {
  const j = jogoDaCaca([BLASTOISE, VENUSAUR_FORA]);
  j.c.T.tgComando('hunt mudkip', {});
  j.passar(100); j.passar(7000); j.passar(14000); j.passar(7000);
  igual(j.pedidos('hunt.select').length, 2, 'segunda tentativa depois de 20 s sem a hunt mudar');
  j.hunt('mudkip_hoenn'); j.passar(21000);
  const m = j.mensagens(); contem(m, '✅ Caçando Mudkip Nv 500.', 'confirmação'); igual(/Não confirmei/.test(m), false, 'sem aviso de falha');
});

/* ---------- lives: cada hora paga é acompanhada até aparecer no jogo (8/12, Kick) ---------- */
caso('8/12 10h48, pergunta dela ("o resgate da Kick também ficou sem funcionar"): 7 horas pagas na Kick entre 05h18 e 09h19 e o fim do bônus no jogo só subiu 3 vezes até 10h19. A conferência antiga, com um resgate guardado por plataforma, dava as horas encavaladas como entregues. Cada hora paga é casada, na ordem, com cada subida do fim do bônus', () => {
  const L = require(path.join(RAIZ, 'pokeidle-lives.user.js')), dia = (h, m) => new Date(2026, 11, 8, h, m).getTime(), hm = (t) => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const resgates = [[5, 18, 'axt'], [5, 40, 'ookina8'], [6, 2, 'axt'], [6, 24, 'ookina8'], [8, 34, 'mecmeno'], [8, 56, 'fnblol'], [9, 19, 'axt']].map((x) => ({ t: dia(x[0], x[1]), h: 1, c: x[2] }));
  const fins = [{ t: dia(5, 12), fim: dia(6, 12) }, { t: dia(6, 2), fim: dia(7, 12) }, { t: dia(8, 28), fim: dia(9, 28) }, { t: dia(9, 11), fim: dia(10, 28) }];
  const e = L.entregasDoResgate(resgates, fins, dia(10, 19));
  igual(e.map((x) => x.estado === 'entregue' ? 'ok' + x.espera : x.estado).join(' | '), 'ok44 | ok168 | ok189 | não entregue | não entregue | não entregue | não entregue', 'estado de cada hora paga às 10h19');
  igual(L.resumoEntregas(e, dia(10, 19), hm), '7 h pagas em 24 h; 3 apareceram no jogo (2 com mais de 60 min de atraso); 0 esperando; 4 NÃO apareceram: ookina8 06:24, mecmeno 08:34, fnblol 08:56, axt 09:19', 'linha do relatório');
  igual(L.entregasDoResgate(resgates.slice(6), fins, dia(9, 50))[0].estado, 'pendente', 'com menos de 60 min a hora ainda está esperando');
  const dia6 = L.entregasDoResgate([{ t: dia(6, 26), h: 1, c: 'ookina8' }, { t: dia(6, 48), h: 1, c: 'cogu' }], [{ t: dia(6, 34), fim: dia(8, 31) }, { t: dia(6, 54), fim: dia(9, 31) }], dia(9, 0));
  igual(dia6.map((x) => x.estado + x.espera).join(' '), 'entregue8 entregue6', 'em 6/12 dois resgates com 22 min de diferença entraram os dois, em 8 e 6 min');
  igual(L.entregasDoResgate([{ t: dia(4, 38), h: 10, c: 'faturetosl' }], [{ t: dia(4, 40), fim: dia(17, 37) }], dia(6, 0)).filter((x) => x.estado === 'entregue').length, 10, 'pacote de 10 h da Twitch: as 10 horas entregues de uma vez');
});

caso('8/12, seção "O que falhou nas últimas 24 h" do relatório da principal: todo aviso de falha (⚠️ ou ❌) que o bot manda fica guardado e é listado; mensagem comum não entra; depois de 24 h sai', () => {
  const c = principal(5000, { tgChat: '1' });
  c.T.enviar('⚠️ Mandei comprar o anúncio 2861316 e o jogo não respondeu em 3 minutos. Confira no jogo se comprou.');
  c.T.enviar('💰 CapivaraZen vendeu Tyranitar Nv 1103 por 114 Gemas.');
  c.T.enviar('❌ Não comprei o anúncio 1: esse anúncio já saiu.');
  const f = c.T.falhasTexto(Date.now());
  igual(f.length, 2, 'avisos de falha guardados'); contem(f[0], 'o jogo não respondeu em 3 minutos', 'texto do primeiro'); contem(f[1], 'Não comprei o anúncio 1', 'texto do segundo');
  igual(c.T.falhasTexto(Date.now() + 25 * 3600e3)[0], 'nenhum aviso de falha nas últimas 24 h', 'um dia depois a lista está vazia');
});

caso('8/12 10h39, raiz do "não achei o Venusaur no time": o jogo manda no pkMud a ficha de todo pokemon que muda, com a vaga no time. A ficha mais nova que o último retrato completo entra por cima dele: com dois Venusaur na conta (um de nível maior na Coleção), "ativo venusaur" escolhe o que ela acabou de pôr no time; pokemon que não está no retrato (captura do Depot) não entra', () => {
  const outro = { id: 555000111, speciesId: 3, nome: 'Venusaur', level: 1300, slot: null };
  const j = jogoDaCaca([BLASTOISE, VENUSAUR_FORA, outro]);
  const mud = (jogo, p) => jogo.c.T.entrada(JSON.stringify({ t: 'estado', estado: { servidorAgora: 1, pkMud: [p] } }));
  const depot = { id: 999000999, speciesId: 247, nome: 'Pupitar', level: 380, slot: null, xp: 1, xpNivel: 0, xpProximo: 2 };
  mud(j, Object.assign({}, VENUSAUR_FORA, { slot: 3, xp: 1, xpNivel: 0, xpProximo: 2 })); mud(j, depot);
  j.c.T.tgComando('ativo venusaur', {});
  j.passar(100); j.passar(7000);
  igual(j.pedidos('team.active').map((o) => o.pokemonId).join(','), '230853281', 'o Venusaur do time é o escolhido, não o de nível maior que está na Coleção');
  contem(j.mensagens(), 'Pondo o Venusaur Nv 1110 para lutar', 'mensagem do pedido');
  const k = jogoDaCaca([BLASTOISE, VENUSAUR_FORA, outro]);
  mud(k, depot); k.c.T.tgComando('ativo pupitar', {}); k.passar(100);
  contem(k.mensagens(), 'Não achei "pupitar" na conta', 'pokemon que só passou pelo pkMud (captura do Depot) não entra no retrato');
});

caso('8/12, varredura dos comandos do Telegram: "anunciar #código PREÇO" com o jogo calado (como o jogo fez com a CoxinhaFria em 10 de 10) terminava em silêncio; agora avisa uma vez aos 20 s', () => {
  const pupitar = { id: 303973481, speciesId: 247, nome: 'Pupitar', level: 57, slot: null, nota: 3.6, potencia: 1, quality: 1.7, ivTotal: 120, shiny: false };
  const j = jogoDaCaca([BLASTOISE, pupitar]);
  j.c.T.tgComando('anunciar #303973481 20', {});
  j.passar(200); j.passar(5000);
  igual(j.pedidos('market.criar').map((o) => o.pokemonId + ':' + o.preco).join(','), '303973481:20', 'o pedido de anúncio vai ao jogo');
  igual(/não respondeu em 20 s/.test(j.mensagens()), false, 'antes dos 20 s não avisa');
  j.passar(21000);
  contem(j.mensagens(), 'Pedi o anúncio do Pupitar Nv 57 (#303973481) por 20 Gemas e o jogo não respondeu em 20 s', 'aviso de anúncio sem resposta');
});

const pendentes = [
  'Treecko Nv 20 da CapivaraZen (custou 50, anunciado a 99): o bot avalia em 269 o pior da espécie. Espera o estudo da régua de avaliação (estudo 19).',
  'Quase de graça em Coins (até 200 mil): só com revenda prevista de 20 Gemas ou mais. A regra está dentro de um tratador grande e ainda não tem entrada própria para teste.',
  'Conferência completa de um anúncio (conferirCompra) com as respostas do jogo simuladas: hoje os testes cobrem a função central de lance e os degraus, não o caminho inteiro.',
];

/* ---------- guias do site lidos todo dia (10/12 08h58, pedido dela) ---------- */
caso('10/12 08h58 e 09h29, pedidos dela: o site dos guias é lido a cada 2 dias (era todo dia até as 09h29); a primeira leitura grava tudo calada; depois só guia novo, alterado ou retirado, ou código de calculadora que mudou, vira mensagem (uma só); código igual não é gravado de novo', () => {
  const c = principal(1000, { ghChave: 'github_pat_' + 'x'.repeat(40) }), T = c.T;
  const guia = (slug, versao, corpo) => ({ slug, titulo: 'Guia ' + slug, categoria: 'caca', tags: ['Caça'], autor: { id: '1', nome: 'Autora' }, atualizadoPor: { id: '2', nome: 'Editor' }, versao, criadoEm: '2026-11-18T10:00:00.000Z', atualizadoEm: '2026-11-' + (10 + versao) + 'T10:00:00.000Z', capaUrl: '/api/imagens/guias/x.png', resumo: '', corpo });
  let codigoDoSite = null;
  let site = [guia('aula-01', 6, ''), guia('rotas', 2, 'texto das rotas ![mapa](/api/imagens/guias/2026/mapa.png) fim'), guia('mercado', 1, 'texto do mercado')];
  /* responde, na ordem, tudo o que o bot pedir ao site e ao GitHub, até ele parar de pedir */
  const girar = () => { let i = 0; for (let voltas = 0; voltas < 500; voltas++) { const p = c.pedidos.slice(i).find((x) => /pokeidleguide\.io|contents\/(guias|site)\/|sendMessage/.test(x.url) && !x.feito); if (!p) break; p.feito = true;
    if (/sendMessage/.test(p.url)) { p.onload({ status: 200, responseText: '{"ok":true,"result":{"message_id":1}}' }); continue; }
    if (/api\/guias\?pagina=1$/.test(p.url)) p.onload({ status: 200, responseText: JSON.stringify({ guias: site.map((g) => Object.assign({}, g, { corpo: undefined })), total: site.length, pagina: 1, paginas: 1 }) });
    else if (/api\/guias\//.test(p.url)) { const g = site.find((x) => p.url.endsWith('/' + x.slug)); p.onload(g ? { status: 200, responseText: JSON.stringify({ guia: g }) } : { status: 404, responseText: '' }); }
    else if (/api\/imagens\//.test(p.url)) p.onload({ status: 200, response: new Uint8Array([137, 80, 78, 71, 1, 2, 3]).buffer });
    else if (codigoDoSite && /pokeidleguide\.io\/(js|data)\//.test(p.url)) p.onload({ status: 200, responseText: codigoDoSite(p.url) });
    else if (/pokeidleguide\.io/.test(p.url)) p.onload({ status: 404, responseText: '' });
    else p.onload({ status: 201, responseText: JSON.stringify({ content: { sha: 'abc' } }) }); } };
  const gravados = () => c.pedidos.filter((p) => p.method === 'PUT' && /contents\/guias\//.test(p.url)).map((p) => decodeURIComponent(p.url.split('/contents/')[1]));
  const mensagens = () => c.pedidos.filter((p) => /sendMessage/.test(p.url)).map((p) => JSON.parse(p.data).text).filter((t) => /^📚/.test(t));
  T.guiasLer('teste'); girar();
  igual(gravados().filter((x) => /^guias\/(aula-01|rotas|mercado)\.md$/.test(x)).length, 3, 'primeira leitura: os 3 guias gravados');
  igual(mensagens().length, 0, 'primeira leitura não manda mensagem');
  const aula = c.pedidos.find((p) => p.method === 'PUT' && /guias\/aula-01\.md/.test(p.url));
  contem(Buffer.from(JSON.parse(aula.data).content, 'base64').toString('utf8'), 'SÓ IMAGEM', 'guia sem texto fica marcado como só imagem, para o Claude ler pela aba');
  igual(gravados().filter((x) => /^guias\/imagens\//.test(x)).join(' '), 'guias/imagens/aula-01/01-x.png guias/imagens/rotas/01-x.png guias/imagens/rotas/02-mapa.png guias/imagens/mercado/01-x.png', 'a capa e as imagens de dentro do texto vão para guias/imagens/SLUG, na ordem');
  igual(Buffer.from(JSON.parse(c.pedidos.find((p) => p.method === 'PUT' && /imagens\/rotas\/02-mapa\.png/.test(p.url)).data).content, 'base64').length, 7, 'a imagem sobe com os bytes que vieram do site');
  contem(Buffer.from(JSON.parse(c.pedidos.find((p) => p.method === 'PUT' && /guias\/rotas\.md/.test(p.url)).data).content, 'base64').toString('utf8'), 'imagens deste guia (2; a primeira é a capa): guias/imagens/rotas/01-x.png, guias/imagens/rotas/02-mapa.png', 'o arquivo do guia diz onde estão as imagens dele');
  const antes = gravados().length;
  T.guiasLer('teste'); girar();
  igual(gravados().length, antes, 'nada mudou no site: nada gravado');
  igual(mensagens().length, 0, 'nada mudou no site: nenhuma mensagem');
  site = [guia('aula-01', 6, ''), guia('rotas', 3, 'texto novo das rotas, com o Ao2 do inicial'), guia('ao2', 1, 'guia novo')];
  T.guiasLer('teste'); girar();
  const m = mensagens();
  igual(m.length, 1, 'mudou: uma mensagem só');
  contem(m[0], '1 novo(s): "Guia ao2"', 'guia novo na mensagem');
  contem(m[0], '1 alterado(s): "Guia rotas"', 'guia alterado na mensagem');
  contem(m[0], '1 retirado(s): "Guia mercado"', 'guia retirado na mensagem');
  igual(JSON.stringify(T.guiasMudancas([{ slug: 'a', versao: 2, atualizadoEm: 'x' }, { slug: 'b', versao: 1, atualizadoEm: 'y' }], { a: ['1|x', 'A'], c: ['1|z', 'C'] }, {}).baixar.map((x) => x.g.slug + ':' + x.tipo)), '["a:alterado","b:novo"]', 'comparação pela versão e pela data');
  igual(JSON.stringify(T.guiasMudancas([{ slug: 'a', versao: 1, atualizadoEm: 'x' }, { slug: 'b', versao: 1, atualizadoEm: 'y' }], { a: ['1|x', 'A'], b: ['1|y', 'B'] }, { a: '1|x' }).baixar.map((x) => x.g.slug + ':' + x.tipo)), '["b:imagens"]', 'guia sem mudança cujas imagens ainda não foram guardadas volta à fila só pelas imagens');
  igual(T.espelhoLigacoes('/js/hunt/worker.js', "import { a } from '../jogo/catalogo.js';\nconst x = await import('./pokemon-da-ficha.js');").join(' '), '/js/jogo/catalogo.js /js/hunt/pokemon-da-ficha.js', 'o espelho segue os import relativos');
  igual(T.espelhoLigacoes('/js/hunt/index.js', "import { marked } from '../../vendor/marked.esm.js'; import('../tier/index.js'); import { analisar } from '../jogo/motor.js';").join(' '), '/js/jogo/motor.js', 'o espelho fica nas calculadoras: bibliotecas de terceiros e as abas que ela dispensou em 10/12 09h29 (Tier List, Ideias, PvP Mensal, Pokédex, WishList) ficam de fora');
  igual(T.espelhoLigacoes('/js/jogo/modulos.js', "export const M = { a: 'shared/prey.mjs', b: 'hunt-analyser.mjs' }; const C = { cr: { caminho: 'assets/creatures.json' } };").join(' '), '/data/jogo/shared/prey.mjs /data/jogo/raiz/hunt-analyser.mjs /data/jogo/assets/creatures.json', 'o espelho pega os módulos e catálogos do jogo listados pelo site');
  const copias = () => c.pedidos.filter((p) => p.method === 'PUT' && /contents\/site\/espelho\.json/.test(p.url)).length;
  let motor = 'versão 1';
  codigoDoSite = (u) => (/jogo\/motor\.js$/.test(u) ? motor : /hunt\/index\.js$/.test(u) ? "import { analisar } from '../jogo/motor.js';" : 'conteúdo de ' + u.split('pokeidleguide.io')[1]);
  T.guiasLer('teste'); girar();
  igual(copias(), 1, 'primeira leitura das calculadoras: uma cópia gravada');
  const avisos = () => T.relatorio.filter((x) => x[1] === 'site dos guias').map((x) => String(x[2]));
  igual(avisos().length, 1, 'primeira cópia das calculadoras não gera aviso (o único até aqui é o dos guias)');
  T.guiasLer('teste'); girar();
  igual(copias(), 1, 'código igual: nada gravado de novo');
  igual(avisos().length, 1, 'código igual: nenhum aviso');
  motor = 'versão 2';
  T.guiasLer('teste'); girar();
  igual(copias(), 2, 'um arquivo mudou: cópia nova gravada');
  igual(avisos().length, 2, 'código que mudou: um aviso');
  contem(avisos()[1], 'o código das calculadoras mudou em 1 arquivo(s) (jogo/motor.js)', 'código que mudou entra na mensagem, com o nome do arquivo');
  const hora = (h) => new Date(2026, 11, 11, h, 30).getTime();
  c.guardado.set('guiasTentouEm', hora(4) - 47 * 3600e3); c.guardado.set('guiasLidoEm', hora(4) - 47 * 3600e3);
  igual(T.guiasHoraDeLer(hora(4)), true, 'às 4h30, com a última leitura há 2 dias: lê');
  c.guardado.set('guiasLidoEm', hora(4) - 23 * 3600e3);
  igual(T.guiasHoraDeLer(hora(4)), false, 'às 4h30, com leitura de ontem: não lê (a cada 2 dias)');
  c.guardado.set('guiasLidoEm', hora(14) - 55 * 3600e3); c.guardado.set('guiasTentouEm', hora(14) - 55 * 3600e3);
  igual(T.guiasHoraDeLer(hora(14)), true, 'computador desligado na madrugada: lê na primeira chance depois de 54 h');
  c.guardado.set('guiasLidoEm', 0); c.guardado.set('guiasTentouEm', hora(14) - 20 * 60e3);
  igual(T.guiasHoraDeLer(hora(14)), true, '10/12 10h20: a primeira leitura foi cortada por uma recarga da página depois de 3 guias; leitura que não terminou tenta de novo em 15 min, não em 2 h');
  c.guardado.set('guiasTentouEm', hora(14) - 10 * 60e3);
  igual(T.guiasHoraDeLer(hora(14)), false, 'antes dos 15 min ainda espera');
});

/* ---------- lembretes da Loja (10/12 09h51, reclamação dela) ---------- */
caso('10/12 09h51, reclamação dela: o lembrete do Pacote de Suprimentos estava mudo (o jogo manda a liberação em estado.loja.comprasCooldown e o script lia estado.comprasCooldown) e o Passe Premium venceu em 10/12 08h04 sem aviso. Agora: suprimentos lidos do lugar certo, repetindo uma vez por dia enquanto ela não comprar; Premium avisa um dia antes, ao vencer e nos 3 dias seguintes', () => {
  const { T } = principal(1000), H = 3600e3;
  igual(T.suprimentosAte({ loja: { comprasCooldown: { supplypack: 1797069362200 } } }), 1797069362200, 'estado real de 10/12: a liberação vem dentro de loja');
  igual(T.suprimentosAte({ comprasCooldown: { supplypack: 1797069362200 } }), 0, 'o lugar antigo não existe mais no jogo');
  const ate = 1797069362200;
  let r = T.avisoSuprimentos(ate, ate - 30 * H, null); igual(r.txt, '', 'mais de um dia antes: nada');
  r = T.avisoSuprimentos(ate, ate - 20 * H, r.a); contem(r.txt, 'Amanhã (', 'um dia antes');
  r = T.avisoSuprimentos(ate, ate - 19 * H, r.a); igual(r.txt, '', 'não repete o aviso da véspera');
  r = T.avisoSuprimentos(ate, ate - 0.5 * H, r.a); contem(r.txt, 'Daqui a 1 hora', 'uma hora antes');
  r = T.avisoSuprimentos(ate, ate + 60e3, r.a); contem(r.txt, 'Liberou o Pacote de Suprimentos', 'na hora');
  r = T.avisoSuprimentos(ate, ate + 5 * H, r.a); igual(r.txt, '', 'no mesmo dia não repete');
  r = T.avisoSuprimentos(ate, ate + 25 * H, r.a); contem(r.txt, 'ainda não foi comprado', 'no dia seguinte, sem compra: lembra de novo');
  r = T.avisoSuprimentos(ate + 7 * 24 * H, ate + 26 * H, r.a); igual(r.txt, '', 'ela comprou (o jogo mandou a liberação seguinte): silêncio até a véspera');
  const fim = 1796900677596;
  let q = T.avisoPremium(fim, fim - 30 * H, null, 239); igual(q.txt, '', 'Premium: mais de um dia antes, nada');
  q = T.avisoPremium(fim, fim - 23 * H, q.a, 239); contem(q.txt, 'O Passe Premium vence em', 'Premium: um dia antes'); contem(q.txt, 'você tem 239', 'diz quantos diamantes ela tem');
  q = T.avisoPremium(fim, fim - 2 * H, q.a, 239); igual(q.txt, '', 'Premium: não repete antes de vencer');
  q = T.avisoPremium(fim, fim + 60e3, q.a, 239); contem(q.txt, 'O Passe Premium venceu em', 'Premium: ao vencer');
  q = T.avisoPremium(fim, fim + 3 * H, q.a, 239); igual(q.txt, '', 'Premium: no mesmo dia não repete');
  let n = 1; for (let d = 1; d <= 6; d++) { q = T.avisoPremium(fim, fim + d * 24 * H, q.a, 239); if (q.txt) n++; }
  igual(n, 4, 'Premium vencido: o aviso da hora e mais três, um por dia, e para');
  q = T.avisoPremium(fim + 30 * 24 * H, fim + 7 * 24 * H, q.a, 189); igual(q.txt, '', 'ela recomprou (fim novo): silêncio até a véspera do vencimento seguinte');
  q = T.avisoPremium(fim, fim + 2 * H, null, 239); contem(q.txt, 'venceu em', 'script instalado com o Premium já vencido (caso de 10/12): avisa na hora');
});

/* ---------- teto por espécie em cada conta (10/12 10h15 e 10h16, decisão dela) ---------- */
caso('10/12 10h15, decisão dela ("coloca um max de 2 por conta"; "compras absurdas não devem entrar nesse teto"): de 8 a 10/12 o bot comprou 15 Charizard em dois dias e meio e só 1 vendeu. Com 2 da mesma espécie em aberto numa conta, essa conta não compra a terceira; shiny não conta; a extra que está na lista do aviso não entra no sorteio', () => {
  const { T } = principal(10355);
  const ab = (nome, via) => ({ nome, via, custo: 40, em: Date.now() });
  /* o estoque real de Charizard de 10/12 10h10: 3 na principal, 5 na CapivaraZen, 5 na CoxinhaFria, 2 na Vortek77 */
  const abertas = [ab('Charizard Nv 1796', 'regra'), ab('Charizard Nv 2115', 'regra'), ab('Charizard Nv 2131', 'regra'),
    ab('Charizard Nv 1999', 'extra CapivaraZen'), ab('Charizard Nv 1777', 'extra CapivaraZen'), ab('Charizard Nv 1318', 'extra CapivaraZen'), ab('Charizard Nv 2000', 'extra CapivaraZen'), ab('Charizard Nv 1797', 'extra CapivaraZen'),
    ab('Charizard Nv 1064', 'extra CoxinhaFria'), ab('Charizard Nv 1301', 'extra CoxinhaFria'), ab('Charizard Nv 1901', 'extra CoxinhaFria'), ab('Charizard Nv 2000', 'extra CoxinhaFria'), ab('Charizard Nv 1628', 'extra CoxinhaFria'),
    ab('Charizard Nv 1287', 'extra Vortek77'), ab('Charizard Nv 1287', 'extra Vortek77'),
    ab('Tyranitar Nv 2370', 'extra CapivaraZen'), ab('Brave Tyranitar Nv 150', 'extra CapivaraZen'), ab('Brave Tyranitar Nv 151', 'extra CapivaraZen'), ab('Snover shiny Nv 302', 'extra CapivaraZen'), ab('Snover shiny Nv 40', 'extra CapivaraZen')];
  igual(T.contasCheiasDaEspecie(abertas, 'Charizard', 2).join(' '), 'capivarazen coxinhafria principal vortek77', 'Charizard: as quatro contas estão no teto');
  igual(T.contasCheiasDaEspecie(abertas, 'Tyranitar', 2).join(' '), '', 'Tyranitar: 1 só na CapivaraZen, ninguém cheio (Brave Tyranitar é outra espécie)');
  igual(T.contasCheiasDaEspecie(abertas, 'Brave Tyranitar', 2).join(' '), 'capivarazen', 'Brave Tyranitar: só a CapivaraZen cheia');
  igual(T.contasCheiasDaEspecie(abertas, 'Snover', 2).join(' '), '', 'shiny em aberto não conta para o teto da revenda comum');
  igual(T.contasCheiasDaEspecie(abertas, 'Charizard', 6).join(' '), '', 'com o teto mudado por ela para 6, ninguém cheio');
  igual(T.travaRevendaEspecie(abertas, 'Charizard').length, 4, 'o teto que vale sem comando dela é 2');
  const E = extra(5000), s1 = Object.assign(sinal(11, 'gemas25', 'regra fixa', 45), { id: 2400001, nome: 'Charizard Nv 1800', pes: 60, fora: ['capivarazen', 'coxinhafria'] });
  E.X.receberSinal(s1);
  contem(E.X.M.sinais[E.X.M.sinais.length - 1][7], 'já tenho o máximo desta espécie', 'a CapivaraZen está na lista das contas cheias: não entra');
  const s2 = Object.assign(sinal(12, 'gemas25', 'regra fixa', 45), { id: 2400002, nome: 'Charizard Nv 1801', pes: 60, fora: ['coxinhafria'] });
  E.X.receberSinal(s2);
  if (String(E.X.M.sinais[E.X.M.sinais.length - 1][7]).indexOf('já tenho o máximo desta espécie') >= 0) throw new Error('a CapivaraZen não está na lista e foi barrada');
});

/* ---------- conta escoando o estoque (10/12 14h21 e 14h27, decisão dela) ---------- */
caso('10/12 14h20: 10 compras e 4 vendas no dia, 37 anúncios e 15 comprados parados na Coleção (CapivaraZen 10 anúncios e 5 esperando, CoxinhaFria 10 e 8, Vortek77 10 e 2, principal 7 e 0). Decisão dela (14h21 e 14h27): a conta com estoque fica fora da compra comum até vender a fila e abrir uma vaga (9 anúncios e nada esperando); uma vez só, depois volta ao normal; compra absurda continua', () => {
  const t = Date.now(), compra = t - 30 * 3600e3;
  const bicho = (id) => ({ id, nome: 'Dragonite', level: 900, nota: 3.9, potencia: 3, quality: 1.3, ivTotal: 120, shiny: false, tm: false });
  const an = (base, n) => Array.from({ length: n }, (x, i) => ({ id: base + i, pid: base + 500 + i, preco: 150, moeda: 'orb', f: { nome: 'Tyranitar', level: 1000 } }));
  const conta = (base, anuncios, parados) => ({ em: t, meusEm: t, versao: '1.79', orbs: 5000, pk: Array.from({ length: parados }, (x, i) => bicho(base + 900 + i)), an: an(base, anuncios) });
  const dados = { CapivaraZen: conta(10000, 10, 5), CoxinhaFria: conta(20000, 10, 8), Vortek77: conta(30000, 10, 2) }, comprasExtras = {};
  for (const n of Object.keys(dados)) for (const p of dados[n].pk) comprasExtras[p.id] = { g: 40, t: compra, esp: 90, nick: n };
  const c = principal(10418, { tgChat: '1', freioCompras: false, extrasDados: dados, comprasExtras }); /* o freio está desligado por ela desde 7/12 */
  const T = c.T, meus = (n) => T.receber(JSON.stringify({ t: 'market', aba: 'meus', k: n, linhas: Array.from({ length: n }, (x, i) => ({ id: 700 + i, estado: 'aberto', tipo: 'pokemon', moeda: 'orb', preco: 200, pokemonId: 800 + i, ficha: { id: 800 + i, nome: 'Snorlax', level: 1200 } })) }));
  igual(T.quemSobeNaVaga('CoxinhaFria', dados.CoxinhaFria, dados.CoxinhaFria.an, t).espera.length, 8, 'a CoxinhaFria tem 8 comprados esperando vaga');
  igual(T.contasEscoando().length, 0, 'antes de a versão rodar a primeira vez, ninguém marcado');
  igual(T.sinalExtras(anuncio(61, 'Gyarados', 1500, 40, false, { compravelEm: t + 60e3 }), 'regra fixa', false, { saida: 120 }), true, 'sem a regra, o aviso sai para as três');
  igual((c.guardado.get('quadroExtras').sinais.slice(-1)[0].fora || []).length, 0, 'e ninguém fica de fora');
  meus(7);
  T.escoarConferir();
  igual(T.contasEscoando().join(' '), 'capivarazen coxinhafria vortek77', 'primeira vez: as três extras marcadas; a principal (7 de 10, nada esperando) não entra');
  contem(T.escoarTexto(), 'CoxinhaFria (10 de 10 anúncios, 8 esperando)', 'o texto diz o estoque de cada conta');
  igual(T.travaRevenda(40, 60, 30, null, false, 'Gyarados'), '', 'a principal segue na compra comum');
  T.sinalExtras(anuncio(62, 'Gyarados', 1500, 40, false, { compravelEm: t + 60e3 }), 'regra fixa', false, { saida: 120 });
  let s = c.guardado.get('quadroExtras').sinais.slice(-1)[0];
  igual((s.fora || []).join(' '), 'capivarazen coxinhafria vortek77', 'compra comum: as três extras fora do sorteio'); igual((s.esc || []).join(' '), 'capivarazen coxinhafria vortek77', 'e o motivo vai junto');
  T.sinalExtras(anuncio(63, 'Gyarados', 1500, 40, false, { compravelEm: t + 60e3 }), 'regra fixa', false, { saida: 400, absurda: true });
  s = c.guardado.get('quadroExtras').sinais.slice(-1)[0];
  igual(s.fora, undefined, 'compra absurda: as extras entram mesmo escoando');
  T.sinalExtras(anuncio(64, 'Gyarados', 1500, 900, true, { compravelEm: t + 60e3 }), 'shiny caro (automático)', true, { saida: 4000 });
  igual(c.guardado.get('quadroExtras').sinais.slice(-1)[0].fora, undefined, 'shiny: regra própria, as extras entram');
  /* 11/12 07h18, Vortek77: dois Charizard Nv 1287 venceram juntos; por um minuto a conta ficou com 9 de 10 e a fila sem os vencidos, e a regra soltou a conta sem nenhuma venda. Agora espera 10 minutos firmes. */
  dados.Vortek77 = conta(30000, 9, 0); c.guardado.set('extrasDados', dados);
  T.escoarConferir();
  igual(T.contasEscoando().join(' '), 'capivarazen coxinhafria vortek77', 'vaga aberta há segundos (anúncio vencido): a Vortek77 continua marcada');
  dados.Vortek77 = conta(30000, 10, 1); for (const p of dados.Vortek77.pk) comprasExtras[p.id] = { g: 35, t: compra, esp: 45, nick: 'Vortek77' };
  c.guardado.set('extrasDados', dados); c.guardado.set('comprasExtras', comprasExtras);
  T.escoarConferir();
  igual(T.contasEscoando().join(' '), 'capivarazen coxinhafria vortek77', 'um minuto depois, 10 de 10 e 1 esperando: segue marcada');
  igual(Object.keys(c.guardado.get('escoarOkDesde') || {}).length, 0, 'e a contagem dos 10 minutos zera');
  /* a Vortek77 vende de verdade: 9 anúncios e nada esperando por mais de 10 minutos */
  dados.Vortek77 = conta(30000, 9, 0); c.guardado.set('extrasDados', dados);
  T.escoarConferir();
  c.guardado.set('escoarOkDesde', { vortek77: Date.now() - 11 * 60e3 });
  T.escoarConferir();
  igual(T.contasEscoando().join(' '), 'capivarazen coxinhafria', 'com a vaga livre e a fila vazia há 11 minutos, a Vortek77 sai da lista');
  /* uma vez só: a Vortek77 enche de novo e não volta para a lista */
  dados.Vortek77 = conta(30000, 10, 2); for (const p of dados.Vortek77.pk) comprasExtras[p.id] = { g: 40, t: compra, esp: 90, nick: 'Vortek77' };
  c.guardado.set('extrasDados', dados); c.guardado.set('comprasExtras', comprasExtras);
  T.escoarConferir();
  igual(T.contasEscoando().join(' '), 'capivarazen coxinhafria', 'cheia de novo, a Vortek77 segue no normal (a regra é de uma vez só)');
  /* a CapivaraZen abre uma vaga mas ainda tem fila: continua fora */
  dados.CapivaraZen = conta(10000, 9, 4); c.guardado.set('extrasDados', dados);
  T.escoarConferir();
  igual(T.contasEscoando().join(' '), 'capivarazen coxinhafria', 'com vaga aberta e 4 esperando, a CapivaraZen continua fora');
  T.tgComando('escoar desligar', {});
  igual(T.contasEscoando().length, 0, '"escoar desligar" solta todas');
  T.escoarConferir();
  igual(T.contasEscoando().length, 0, 'e a marcação automática não se repete');
  meus(10);
  T.tgComando('escoar ligar', {});
  igual(T.contasEscoando().join(' '), 'principal capivarazen coxinhafria vortek77', '"escoar ligar" marca de novo quem está sem vaga, a principal em 10 de 10 também');
  contem(T.travaRevenda(40, 60, 30, null, false, 'Gyarados'), 'escoando o estoque', 'a principal marcada não entra em compra comum');
  igual(T.travaRevenda(40, 400, 30, null, true, 'Gyarados'), '', 'compra absurda passa na principal');
  /* a extra diz o motivo certo */
  const E = extra(5000), s1 = Object.assign(sinal(21, 'gemas25', 'regra fixa', 45), { id: 2400011, nome: 'Gyarados Nv 1500', pes: 60, fora: ['capivarazen'], esc: ['capivarazen'] });
  E.X.receberSinal(s1);
  contem(E.X.M.sinais[E.X.M.sinais.length - 1][7], 'escoando o estoque', 'a CapivaraZen marcada não entra e diz por quê');
});

/* ---------- compra que sobe da fila não é compra nova (10/12 15h50) ---------- */
caso('10/12 15h50, CapivaraZen: vendeu o Tyranitar Nv 2370 (245 Gemas) e, 30 s depois, o Charizard Nv 1797 comprado em 9/12 23h38 por 45 subiu da fila com a mensagem "comprou Charizard Nv 1797 por 45 Gemas (sorteio 4/4) e já anunciou por 140". Ela leu como compra nova logo depois da venda (16h06). Quem já foi avisado como "espera vaga" sai como subida da fila, com o dia da compra; compra anunciada na hora continua "comprou e já anunciou"', () => {
  const { X } = extra(5594), ontem = Date.now() - 16 * 3600e3 - 12 * 60e3, d = new Date(ontem), dois = (n) => String(n).padStart(2, '0');
  const naFila = X.textoCompraAnunciada('CapivaraZen', 'Charizard Nv 1797', 185334097, { t: ontem, pid: 185334097, nome: 'Charizard Nv 1797', preco: 45, custoG: 45, txt: '45 Gemas', part: 4, fam: 4, avisouFila: true }, 140);
  contem(naFila, 'abriu vaga e o Charizard Nv 1797 (#185334097), comprado ', 'diz que subiu da fila');
  contem(naFila, d.toDateString() === new Date().toDateString() ? 'hoje às ' : 'em ' + dois(d.getDate()) + '/' + dois(d.getMonth() + 1), 'diz quando foi comprado');
  contem(naFila, 'Não é compra nova', 'diz que não é compra nova');
  if (/ comprou /.test(naFila) || /já anunciou/.test(naFila)) throw new Error('subida da fila saiu com o texto de compra nova: ' + naFila);
  const naHora = X.textoCompraAnunciada('CapivaraZen', 'Tyranitar Nv 2370', 24184042, { t: Date.now(), pid: 24184042, nome: 'Tyranitar Nv 2370', preco: 120, custoG: 120, txt: '120 Gemas', part: 4, fam: 4 }, 274);
  contem(naHora, 'CapivaraZen comprou Tyranitar Nv 2370 (#24184042) por 120 Gemas (sorteio 4/4) e já anunciou por 274 Gemas', 'compra anunciada na hora: mensagem de sempre (a mesma de 10/12 10h41)');
});

/* ---------- freio em erro grosseiro (11/12 06h06, decisão dela) ---------- */
caso('11/12 06h06: as 4 contas com 10 de 10 anúncios, 1 venda na madrugada, e a principal comprou 4 de 22h a 0h16 (Blastoise Nv 1005 a 40, Abomasnow Nv 2543 a 50, Venusaur Nv 1627 a 150, Chimchar Nv 66 a 100, todos com 1 ou 2 no sorteio). Decisão dela: "preciso ver esses anúncios sendo vendidos antes de comprar qualquer outra coisa, a menos que seja erro grosseiro, algo muito, muito, muito descontado". "freio erro": comum em Gemas só até 10% do pessimista sem a taxa; em Coins só o quase de graça; shiny só até 10% da menor estimativa', () => {
  const c = principal(10063, { tgChat: '1', freioCompras: false }), T = c.T;
  igual(T.travaRevenda(100, 169, 30, null, false, 'Chimchar', 213, false), '', 'sem freio, o Chimchar Nv 66 a 100 (pessimista 213) passava, como passou às 0h16');
  T.tgComando('freio erro', {});
  igual(c.guardado.get('freioCompras'), 'erro', 'o comando liga o modo de erro grosseiro');
  contem(T.freioTexto(), 'ERRO GROSSEIRO', 'a resposta diz o modo'); contem(T.freioTexto(), '10%', 'e o corte');
  contem(T.travaRevenda(100, 169, 30, null, false, 'Chimchar', 213, false), 'erro grosseiro', 'o Chimchar a 100 (compra comum) não entra');
  contem(T.travaRevenda(40, 39, 30, null, false, 'Blastoise', 70, false), 'erro grosseiro', 'o Blastoise a 40 pelo modelo geral não entra');
  contem(T.travaRevenda(45, 220, 30, null, true, 'Gyarados', 150, false), 'erro grosseiro', 'compra absurda comum (45 Gemas, pessimista 150) também não entra: 45 passa de 10% de 130');
  igual(T.travaRevenda(12, 400, 30, null, true, 'Gyarados', 300, false), '', 'erro de anúncio: 12 Gemas no que rende 261 no pessimista entra');
  contem(T.travaRevenda(11, 120, 30, null, true, 'Chandelure', 137, true), 'Coins', 'o Chandelure Nv 1787 a 55 milhões de Coins (10/12 14h57) não entra: em Coins só o quase de graça');
  igual(T.travaRevenda(0.04, 100, 30, null, true, 'Camerupt', null, true), '', 'pokemon a 200 mil Coins (quase de graça) entra');
  igual(T.shinyForte(true, 1800, 5500, 5620, 3900), false, 'shiny: o Blastoise shiny Nv 872 a 1.800 (33% da menor estimativa, 10/12 20h02) não entra');
  igual(T.shinyForte(true, 380, 5500, 5620, 3900), true, 'shiny a 380 (até 10% da menor estimativa) entra');
  T.tgComando('freio erro 25', {});
  igual(T.travaRevenda(30, 200, 30, null, true, 'Gyarados', 150, false), '', 'com "freio erro 25", 30 Gemas no que rende 130 entra');
  T.tgComando('freio ligar', {});
  igual(T.travaRevenda(45, 220, 30, null, true, 'Gyarados', 150, false), '', '"freio ligar" volta ao freio de antes: a absurda passa');
  contem(T.travaRevenda(100, 169, 30, null, false, 'Chimchar', 213, false), 'freio de compras ligado', 'e a comum não');
  T.tgComando('freio desligar', {});
  igual(T.travaRevenda(100, 169, 30, null, false, 'Chimchar', 213, false), '', '"freio desligar" solta');
});

caso('16/12 13h00, ok dela ("pode corrigir, pode implementar a correção"): a correção do modelo pelo mercado recente é por faixa de nível e potência, não mais por faixa de preço (o nível alto caiu muito mais que o baixo e a faixa de preço misturava os dois)', () => {
  const { T } = principal(10438, {});
  igual([T.v3DriftSeg(20, 1), T.v3DriftSeg(499, 4), T.v3DriftSeg(500, 5), T.v3DriftSeg(999, 3), T.v3DriftSeg(1000, 4), T.v3DriftSeg(3500, 5)].join(','), '0,1,5,3,7,8', 'segmento = faixa de nível (até 499, 500 a 999, 1.000+) vezes grupo de potência (P1 a P3, P4, P5)');
  const cheio = (r, n) => Array.from({ length: n }, () => r);
  /* fatores medidos no backtest de 15/12: nível baixo perto de 0,77, nível 1.000+ P1 a P3 a 0,52 e P5 a 0,73 */
  const f = T.v3DriftFatores([cheio(0.77, 200), cheio(0.72, 60), cheio(0.78, 40), cheio(0.44, 82), cheio(0.62, 41), cheio(0.76, 29), cheio(0.52, 318), cheio(0.61, 143), cheio(0.73, 104)]);
  igual(f.join(','), '0.77,0.72,0.78,0.44,0.62,0.44,0.52,0.61,0.73', 'cada segmento com 30+ vendas usa a própria mediana; o de 29 vendas usa a faixa de nível inteira (152 vendas, mediana 0,44)');
  igual(T.v3DriftFatores([cheio(0.1, 40), cheio(2, 40), [], [], [], [], [], [], cheio(0.9, 5)]).join(','), '0.3,1.15,1.15,0.9,0.9,0.9,0.9,0.9,0.9', 'piso de 0,3 e teto de 1,15; o P5 sem vendas usa a faixa de nível dele (80 vendas, preso no teto); faixa de nível sem 30 vendas usa o geral (mediana das 85 vendas, 0,9)');
  igual(T.v3DriftFatores([[], [], [], [], [], [], [], [], cheio(0.5, 20)]).join(','), '1,1,1,1,1,1,1,1,1', 'com menos de 60 vendas ao todo não corrige nada');
  contem(T.v3DriftTexto(), 'nível 1.000 ou mais: P1 a P3', 'o relatório mostra os nove fatores');
  igual(require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8').indexOf('V3_DRIFT_CORTES'), -1, 'a correção por faixa de preço saiu do código');
});

caso('18/12 00h30: "A IA chegou a US$ 80,04 neste mês e parou" com US$ 74,37 de crédito ainda no Console (o crédito dela renova perto do dia 13 e o bot contava o mês do calendário). Pedido dela de 18/12 08h46: religar, não bloquear mais e gastar menos consulta', () => {
  const d = (a, m, dia, h) => new Date(a, m - 1, dia, h || 12).getTime();
  const { T, guardado } = principal(10438, { apiKey: 'teste', apiGasto: { mes: '2026-12', usd: 80.04, chamadas: 2687 } });
  igual(T.iaCiclo(d(2026, 12, 18), 13).chave, 'ciclo 2026-12-13', '18/12 está no ciclo que começou em 13/12');
  igual(T.iaCiclo(d(2027, 1, 5), 13).chave, 'ciclo 2026-12-13', '5/1 ainda é o mesmo ciclo (o mês do calendário virou, o crédito não)');
  igual(T.iaCiclo(d(2027, 1, 13), 13).chave, 'ciclo 2027-01-13', 'no dia 13 começa o ciclo novo e a conta zera');
  igual(Math.round(T.iaCiclo(d(2026, 12, 18, 0), 13).diasRestantes), 26, 'dias até o crédito renovar');
  igual(T.gastoCiclo().usd, 25.63, 'na troca, os US$ 80,04 do mês viram os US$ 25,63 gastos desde 13/12 (crédito de 100, sobrando 74,37 no Console dela)');
  igual(T.iaLigada(), true, 'a IA volta a funcionar');
  igual(T.comandoIa('ia gasto 81'), true, 'comando reconhecido'); igual(T.iaLigada(), false, 'com o gasto do ciclo acima do teto de 80 ela para');
  T.comandoIa('ia teto 95'); igual(T.iaLigada(), true, '"ia teto 95" sobe o teto pelo Telegram e religa');
  T.comandoIa('ia ciclo 14'); igual(guardado.get('iaCicloDia'), 14, 'o dia da renovação muda pelo Telegram'); igual(T.gastoCiclo().usd, 81, 'e o gasto do ciclo não some com a troca do dia');
  igual(T.comandoIa('ia teto 0'), true, 'teto fora da faixa é recusado com explicação'); igual(guardado.get('iaTeto'), 95, 'e não muda nada');
  contem(T.iaTexto(), 'neste ciclo do crédito', 'o comando "ia" mostra gasto, teto, ritmo e renovação');
  igual(T.comandoIa('iate'), false, 'outra palavra não é o comando');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  igual(fonte.indexOf('SIM_IA_FRACAO'), -1, 'a consulta de shiny a até 70% do modelo saiu: só consulta a até 50%, a faixa que pode virar compra');
  contem(fonte, "const SIM_COMPRA_FRACAO = 0.5, SIM_IA_DIA = 600;", 'faixa de consulta de shiny');
  contem(fonte, "freioModo() === 'erro' ? freioBarra(emGemas(r), true, c.pes || 0, r.moeda !== 'orb') : ''", 'no freio em erro grosseiro, a compra que o freio barra de qualquer jeito não vai para a IA');
});

caso('17/12 13h04: três "parou de dar sinal ... A aba dela pode estar travada" e três "voltou" com as quatro contas jogando (o GitHub ficou sem aceitar gravação de 12:58 a 13:06). Pedido dela de 17/12 21h15: "Não dá pra falar que teve um erro de conexão sem ter tido"', () => {
  const { T } = principal(10438, {});
  const t = Date.now(), min = 60e3, ex = (a, b, c, d) => ({ CapivaraZen: { em: t + ((d || 0) - a) * min, versao: '1.84' }, CoxinhaFria: { em: t + ((d || 0) - b) * min, versao: '1.84' }, Vortek77: { em: t + ((d || 0) - c) * min, versao: '1.84' } }); /* minutos sem gravar de cada extra, d minutos depois de t */
  const A = {};
  igual(T.extrasSemSinal(ex(8, 8, 6), A, t, t, t - 3600e3, false).length, 0, 'as três sem gravar há 6 a 8 min: ninguém é acusado');
  igual(T.extrasSemSinal(ex(1, 1, 1, 3), A, t + 3 * min, t + 3 * min, t - 3600e3, false).length, 0, 'voltaram antes de 20 min: nenhuma mensagem, nem de volta');
  igual(Object.keys(A).length, 0, 'e nada fica marcado');
  const B = {}, um = T.extrasSemSinal(ex(1, 9, 1), B, t, t, t - 3600e3, false);
  igual(um.length, 1, 'uma extra parada há 9 min com as outras gravando: avisa essa conta'); contem(um[0][0], 'CoxinhaFria parou de dar sinal há 9 min, e as outras contas seguem dando', 'texto');
  const volta = T.extrasSemSinal(ex(1, 1, 1, 5), B, t + 5 * min, t + 5 * min, t - 3600e3, false); igual(volta.length, 1, 'quando ela volta, avisa'); contem(volta[0][0], 'CoxinhaFria voltou', 'texto da volta');
  const C = {}; T.extrasSemSinal(ex(6, 6, 6), C, t, t, t - 3600e3, true);
  const longo = T.extrasSemSinal(ex(27, 27, 27, 21), C, t + 21 * min, t + 21 * min, t - 3600e3, true);
  igual(longo.length, 1, 'todas paradas há mais de 20 min: uma mensagem só'); contem(longo[0][0], 'Isso é do GitHub, não das abas', 'com a principal também sem gravar, diz que é o GitHub');
  igual(T.extrasSemSinal(ex(40, 40, 40, 34), C, t + 34 * min, t + 34 * min, t - 3600e3, true).length, 0, 'e não repete');
  const D = {}; T.extrasSemSinal(ex(6, 6, 6), D, t, t, t - 3600e3, false);
  contem(T.extrasSemSinal(ex(27, 27, 27, 21), D, t + 21 * min, t + 21 * min, t - 3600e3, false)[0][0], 'a principal está gravando no GitHub normalmente', 'com a principal gravando, diz que são as abas das extras');
  igual(T.extrasSemSinal(ex(9, 9, 9), {}, t, t - 5 * min, t - 3600e3, false).length, 0, 'se a própria principal não está lendo o GitHub, não diz nada');
});

caso('16/12 17h11: três "A conta principal não publica nada há N min" com a principal jogando e gravando o painel (só o pulso das 16h55 não chegou ao arquivo dos avisos). A ponte confere o painel antes de avisar e a gravação do quadro que falha tenta de novo', () => {
  const c = carregar(path.join(RAIZ, 'pokeidle-extra-ponte.user.js'), { guardado: { tgToken: 'tokendeteste', tgChat: '1' } });
  const t = Date.now(), min = 60e3;
  igual(c.T.principalMuda(t, t - 55 * min, t - 4 * min), false, 'aviso velho de 55 min com o painel gravado há 4 min: a principal está viva, não avisa');
  igual(c.T.principalMuda(t, t - 55 * min, t - 52 * min), true, 'aviso e painel parados há mais de 50 min: avisa');
  igual(c.T.principalMuda(t, t - 55 * min, 0), false, 'painel que não deu para ler não vira aviso');
  igual(c.T.principalMuda(t, t - 20 * min, t - 60 * min), false, 'com aviso novo não há o que conferir');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  contem(fonte, "else if (!ok && (vez || 0) < 3) setTimeout(() => { if (!quadroGhOcupado) quadroGitHub((vez || 0) + 1); }, 90e3);", 'a gravação do quadro que falha tenta de novo em 90 s, até 3 vezes');
});

caso('18/12, pedido dela de 17/12 21h15 (ponto 2 da lista): a janela "Confirme que você é humano" do jogo (v1.555.4) vira aviso com o nome da conta se ficar 45 s na tela; "não carregou" recarrega a página uma vez por hora; o script nunca clica; texto e regra iguais nas quatro contas', () => {
  const { T } = principal(10438, {}), { X } = extra(5000), t = Date.now(), s = 1000;
  for (const [quem, F] of [['principal', T], ['extra', X]]) {
    const H = { desde: 0, avisou: 0, recarregou: 0 };
    igual(F.humanoPasso(H, 'clique', t), '', quem + ': janela que acabou de aparecer não avisa (a verificação costuma passar sozinha)');
    igual(F.humanoPasso(H, 'clique', t + 40 * s), '', quem + ': 40 s ainda espera');
    igual(F.humanoPasso(H, 'clique', t + 60 * s), 'avisar', quem + ': 60 s na tela, avisa');
    igual(F.humanoPasso(H, 'clique', t + 80 * s), '', quem + ': não repete em seguida');
    igual(F.humanoPasso(H, 'clique', t + 32 * 60 * s), 'avisar', quem + ': se continuar, avisa de novo depois de 30 min');
    igual(F.humanoPasso(H, '', t + 33 * 60 * s), 'voltou', quem + ': quando some, diz que passou');
    igual(F.humanoPasso(H, '', t + 34 * 60 * s), '', quem + ': e fica calado');
    const G = { desde: 0, avisou: 0, recarregou: 0 };
    igual(F.humanoPasso(G, 'falha', t), 'recarregar', quem + ': "a verificação não carregou" recarrega a página');
    igual(F.humanoPasso(G, 'falha', t + 20 * s), '', quem + ': não recarrega de novo na mesma hora');
    igual(F.humanoPasso(G, 'falha', t + 60 * s), 'avisarFalha', quem + ': se recarregar não resolveu, avisa');
    igual(F.humanoPasso({ desde: 0, avisou: 0, recarregou: 0 }, '', t), '', quem + ': sem janela, nada');
    igual(F.humanoNaTela(), '', quem + ': tela sem a janela');
  }
  igual(T.humanoTexto('avisar', 'Vortek77'), X.humanoTexto('avisar', 'Vortek77'), 'mesma mensagem na principal e nas extras');
  contem(T.humanoTexto('avisar', 'Vortek77'), 'Vortek77: o jogo abriu a janela "Confirme que você é humano"', 'a mensagem diz qual conta');
  for (const arq of ['pokeidle-monitor.user.js', 'pokeidle-extra.user.js']) { const f = require('fs').readFileSync(path.join(RAIZ, arq), 'utf8'), a = f.indexOf('function humanoNaTela'), b = f.indexOf('setInterval(humanoVigia'); igual(/\.click\(|dispatchEvent|\.focus\(/.test(f.slice(a, b)), false, arq + ': a vigia da verificação de humano não clica em nada'); }
});

caso('18/12 11h24, pedido dela ("chegou um monte de mensagem de anunciou ... é pra deixar com aquela setinha lá de reanúncio ... e escrevendo reanúncio"): em 18/12 a principal mandou as extras anunciarem de novo quatro anúncios vencidos e saiu "✅ X anunciou", como se fosse anúncio novo', () => {
  const { T } = principal(10438, {}), { X } = extra(5000);
  const a = T.textoReanuncio('CoxinhaFria', 'Tyranitar Nv 1035 (P5, Q 1,166, nota 4,415)', 277225101, 300, 3, ' Custo 250, lucro ~20.');
  igual(a, '🔁 Reanúncio · CoxinhaFria: Tyranitar Nv 1035 (P5, Q 1,166, nota 4,415) (#277225101) venceu sem vender e voltou ao Mercado a 300 Gemas (3ª vez). Custo 250, lucro ~20.', 'texto do reanúncio');
  igual(X.textoReanuncio('CoxinhaFria', 'Tyranitar Nv 1035 (P5, Q 1,166, nota 4,415)', 277225101, 300, 3, ' Custo 250, lucro ~20.'), a, 'o mesmo texto na extra');
  contem(T.textoReanuncio('Principal', 'Snorlax Nv 1258', 5, 125, 1, ''), 'voltou ao Mercado a 125 Gemas.', 'na primeira vez não escreve a contagem');
  const mon = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8'), ext = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-extra.user.js'), 'utf8');
  contem(mon, "publicarComando(nick, { a: 'anunciar', pid: x.pid, p, d: 3, auto: 1, v: (x.relistes || 0) + 1 });", 'a principal diz à extra que o anúncio venceu e quantas vezes');
  contem(ext, "voltou || vez ? textoReanuncio(nome, fichaTxt(p), pid, l.preco, vez, cu)", 'a extra escreve Reanúncio quando a principal avisa ou quando ela mesma viu vencer');
  contem(ext, "que esperava na Coleção, voltou ao Mercado a ", 'estoque que esperava vaga não sai como anúncio novo');
});

caso('18/12, pedido dela de 17/12 22h02 ("esses avisos aí de TM ou refino. Pode pedir pro Fable tirar também ... quando eu olho a pergunta já expirou o prazo"): pokemon com TM ou refino desce a escada sozinho; só shiny ou lendário que não foi compra do bot segue com o ok dela (decisão de 7/12)', () => {
  const { T } = principal(10438, {});
  const pl = { manual: 'tem TM ou refino, que as vendas comparadas não têm', piso: 100 };
  igual(T.soltarTravaTm(pl), true, 'plano guardado com a trava: a trava sai'); igual(pl.manual, '', 'e o plano passa a descer sozinho');
  const sh = { manual: 'shiny ou lendário' }; igual(T.soltarTravaTm(sh), false, 'shiny ou lendário não muda'); igual(sh.manual, 'shiny ou lendário', 'segue com o ok dela');
  const mon = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  contem(mon, "const manual = f.shiny || ehLendario(f.nome) ? 'shiny ou lendário' : '';", 'plano novo não nasce mais com a trava de TM ou refino');
});

caso('18/12, lista do assistente: aviso de bônus só com o que fazer (16/12 00h05 e 00h45), captura de nota 3,5 (Pupitar de 17/12), Depot e Coleção perto de 5.000, custo do item vendido (Key Fragment de 15/12) e pergunta que sobrevive à recarga', () => {
  const { T, guardado } = principal(10438, {}), { X } = extra(5000), t = Date.now(), h = 3600e3;
  igual(T.boostPedeAcao('Capture Boost', t, null), false, 'Capture do Passe não se renova por resgate: sem aviso');
  igual(T.boostPedeAcao('Twitch Capture Boost', t, null), false, 'Capture da Twitch é renovado sozinho: sem aviso');
  igual(T.boostPedeAcao('Twitch XP', t, null), false, 'XP da Twitch: sem aviso (27/11)');
  igual(T.boostPedeAcao('Twitch Shiny Boost', t + 2 * h, { t, horas: 2 }), false, 'Shiny da Twitch que o monitor pediu para o dia de Passe: sem aviso');
  igual(T.boostPedeAcao('Twitch Shiny Boost', t + 2 * h, null), true, 'Shiny da Twitch que ela pediu: avisa, ela pode resgatar mais');
  igual(T.boostPedeAcao('Twitch Shiny Boost', t + 30 * h, { t, horas: 2 }), true, 'pedido antigo do Passe não cala um Shiny de outro dia');
  const mon = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  contem(mon, 'const CAPTURA_NOTA_MIN = 3.5;', 'captura de nota 3,5 ou mais é avaliada e avisada');
  for (const [quem, F] of [['principal', T], ['extra', X]]) {
    const A = {};
    igual(F.lotacaoAviso('Vortek77', 900, 1200, A, t).length, 0, quem + ': longe do teto, nada');
    const m = F.lotacaoAviso('Vortek77', 4600, 1200, A, t); igual(m.length, 1, quem + ': Depot a 92% avisa'); contem(m[0], 'Vortek77: o Depot está com 4.600 de 5.000', quem + ': texto');
    igual(F.lotacaoAviso('Vortek77', 4700, 1200, A, t + h).length, 0, quem + ': não repete antes de 12 h');
    igual(F.lotacaoAviso('Vortek77', 4700, 4800, A, t + h).length, 1, quem + ': a Coleção tem aviso próprio');
  }
  igual(T.itensGastos(11, 0, 0, 2, 0), 9, 'Key Fragment: 11 comprados, nenhum vendido, 0 na mochila e 2 saindo agora: 9 foram gastos na casa');
  igual(Math.round(T.custoFifoItem([{ em: 1, qtd: 9, bruto: 1638, moeda: 'orb' }, { em: 2, qtd: 1, bruto: 129, moeda: 'orb' }, { em: 3, qtd: 1, bruto: 105, moeda: 'orb' }], 9, 2, (x) => x)), 234, 'o custo das 2 vendidas é 129 + 105 = 234, não 364');
  igual(T.itensGastos(11, 0, null, 2, 0), 0, 'sem a leitura da mochila não supõe nada');
  igual(T.itensGastos(5, 1, 3, 1, 0), 0, 'tudo o que foi comprado ainda está na conta: nada gasto');
  guardado.set('propostasGuardadas', [{ id: 'abc', acao: 'depotENpc', dados: { ids: [1] }, expira: t + h }, { id: 'velha', acao: 'depotENpc', dados: { ids: [2] }, expira: t - h }]);
  igual(!!T.propostaGuardada('abc'), true, 'pergunta guardada vale depois da recarga da aba'); igual(T.propostaGuardada('abc'), null, 'e só uma vez');
  igual(T.propostaGuardada('velha'), null, 'a que passou do prazo não vale');
});

caso('18/12 11h24, decisão dela (escolheu "Desce sozinho"), mudada por ela em 20/12 08h58 para 10% a cada 6 h ("pode descer abaixo do piso, mas de forma gradual"): no piso há 6 h sem vender, o anúncio baixa sozinho, nas quatro contas; a pergunta com botão do piso saiu ("eu nunca respondo quando tá válida a pergunta, e aí só tá atrasando a escadinha e a venda")', () => {
  const { T } = principal(10438, {}), t = Date.now(), h = 3600e3;
  igual(T.descidaNoPiso(44, 44, t - 7 * h, 0, t), 40, 'Sceptile no piso de 44 há 7 h: baixa 10%, para 40, sem perguntar');
  igual(T.descidaNoPiso(44, 44, t - 5 * h, 0, t), 0, 'com menos de 6 h no piso, espera');
  igual(T.descidaNoPiso(40, 44, t - 5 * h, t - 5 * h, t), 0, 'depois de um corte, o seguinte só em 6 h');
  igual(T.descidaNoPiso(40, 44, t - 7 * h, t - 7 * h, t), 36, '6 h depois, baixa de novo');
  igual(T.descidaNoPiso(4, 44, t - 7 * h, 0, t), 3, 'em preço pequeno o degrau é de pelo menos 1 Gema');
  igual(T.descidaNoPiso(60, 44, t - 30 * h, 0, t), 0, 'acima do piso quem manda é a escada normal');
  igual(T.descidaNoPiso(1, 44, t - 30 * h, 0, t), 0, 'a 1 Gema não há o que baixar');
  const mon = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  igual(mon.indexOf("está no piso de ' + fmt(pl.piso) + ' há mais de 6 h sem vender"), -1, 'a pergunta do piso da principal saiu');
  igual(mon.indexOf("chegou ao piso de ' + fmt(pisoSb)"), -1, 'a pergunta do piso das extras saiu');
  contem(mon, "const np = !pl.manual && !(pl.seguraAte > agora)", 'shiny ou lendário com o ok dela e preço que ela mexeu há pouco ficam de fora');
});

caso('18/12 11h40, pedido dela ("é para avisar qualquer coisa que possa ser vendido que foi capturado ... nota 3,5 ou P5 ... e avise também com a estimativa do preço"): a extra avisa a captura vendável também quando ela cai no Depot, pelo mesmo corte da principal', () => {
  const { X } = extra(5000);
  const pk = (id, o) => Object.assign({ id, nome: 'Larvitar', level: 20, potencia: 1, nota: 2.9, caughtBy: 'CapivaraZen' }, o);
  igual(JSON.stringify(X.capturasVendaveis([pk(100), pk(101, { potencia: 5, nota: 4.178 })], 0)), '{"maior":101,"ids":[]}', 'primeira leitura: só guarda o maior código, sem avisar o que já existia');
  const r = X.capturasVendaveis([pk(100, { nota: 3.9 }), pk(102), pk(103, { potencia: 5, nota: 3.1 }), pk(104, { nota: 3.59 }), pk(105, { shiny: true }), pk(106, { nota: 3.8, caughtBy: 'outro' }), pk(107, { potencia: 4, nota: 3.2 })], 101);
  igual(r.ids.join(','), '103,104,105', 'P5, nota 3,5 ou mais e shiny avisam; nota baixa, P4 de nota baixa, compra de outro treinador e o que já tinha sido visto não');
  igual(r.maior, 107, 'o maior código visto anda');
  const mon = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8'), ext = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-extra.user.js'), 'utf8');
  contem(ext, 'const CAPTURA_NOTA_VENDE = 3.5;', 'corte da extra'); contem(mon, 'const CAPTURA_NOTA_MIN = 3.5;', 'mesmo corte na principal');
});

/* ---------- PvP Mensal no arquivo exportado (26/12 19h45, pedido dela: "toda vez que eu exportar relatório é pra vir isso") ---------- */
caso('26/12 19h06, ela exportou e o relatório veio sem a posição do PvP Mensal ("PvP: o jogo não respondeu agora"): a linha do Mensal traz posição, pontos, corte, folga e a hora da leitura', () => {
  const { T } = principal(10434);
  const lido = new Date(2026, 11, 26, 17, 6).getTime();
  const linha = T.pvpMensalRelatorio({ quando: lido, eu: { pos: 1843, pontos: 31062 }, cortes: { 2000: { pontos: 30890, quando: lido } } });
  contem(linha, '1.843º, 31.062 pontos', 'posição e pontos'); contem(linha, 'o 2.000º tem 30.890', 'corte do 2.000º'); contem(linha, 'folga 172', 'folga'); contem(linha, 'lido em 26/12/2026', 'hora da leitura');
  contem(T.pvpMensalRelatorio(null), 'ainda sem leitura', 'sem leitura guardada, a linha diz isso em vez de sumir');
  const semCorte = T.pvpMensalRelatorio({ quando: lido, eu: { pos: 1843, pontos: 31062 }, cortes: {} });
  contem(semCorte, '31.062 pontos.', 'sem o corte lido, vem só a posição e os pontos'); igual(semCorte.indexOf('folga') < 0, true, 'sem corte não inventa folga');
});

/* ---------- Ovo que o jogo não confirmou (27/12 12h01, print dela) ---------- */
caso('27/12 12h01, o jogo lançou versão nova na hora de pôr o Mystery Egg P3 e os ovos pararam sem ter como religar: uma falha tenta de novo, duas seguidas param', () => {
  const { T } = principal(11147);
  igual(T.ovoDepoisDaFalha(1), 'tentar', 'a primeira falha só tenta de novo no ciclo seguinte');
  igual(T.ovoDepoisDaFalha(2), 'parar', 'duas seguidas param e avisam, com o "ovos ligar" na mensagem');
  igual(T.ovoDepoisDaFalha(3), 'parar', 'continua parado depois disso');
});

module.exports = { casos, pendentes };

caso('19/12 16h02, decisão dela ("a regra é essa daí"): Boss Token para a Torre: 6 na mochila a até 6 Gemas; a 4 ou menos compra até ter 20; a 7 não compra', () => {
  const { T } = principal(1156);
  const linha = (id, preco, qtd) => ({ id, estado: 'aberto', moeda: 'orb', preco, qtd: qtd || 1, vendedor: 'alguem' + id, compravelEm: 0 });
  const soma = () => [...T.lances.values()].reduce((n, L) => n + (L.r.qtdCompra || 1), 0);
  T.entrada(JSON.stringify({ t: 'estado', items: { 70000: 4 } }));
  T.estoqueNaLista({ itemId: 70000, linhas: [linha(1, 7), linha(2, 8)] });
  igual(T.lances.size, 0, 'a 7 e a 8 não compra');
  T.estoqueNaLista({ itemId: 70000, linhas: [linha(3, 6), linha(4, 6), linha(5, 6), linha(6, 7)] });
  igual(soma(), 2, 'com 4 na mochila, a 6 compra só as 2 que faltam para 6');
  T.lances.clear();
  T.entrada(JSON.stringify({ t: 'estado', items: { 70000: 6 } }));
  T.estoqueNaLista({ itemId: 70000, linhas: [linha(7, 5), linha(8, 6)] });
  igual(T.lances.size, 0, 'com 6 na mochila, a 5 não compra');
  T.estoqueNaLista({ itemId: 70000, linhas: [linha(9, 4, 10), linha(10, 3, 10), linha(11, 5, 10)] });
  igual(soma(), 14, 'com 6 na mochila, a 4 ou menos compra até ter 20 (10 a 3 e 4 a 4)');
});

caso('19/12 22h34, pedido dela ("eu gostaria que ficasse automático, sim"; "vamos manter esses 30 milhões por agora"): roletada paga do Prey, a mesma decisão na principal e nas extras', () => {
  const { T } = principal(1156);
  const { X } = extraCheia([]);
  const c = (lista, bonus, est, n) => ({ lista, pk: null, bonus, est, n: n || [0, 0, 0] });
  for (const [nome, P] of [['monitor', T.preyPasso], ['extra', X.preyPasso]]) {
    const passo = (cc, alvos, umGolpe, teto) => { const r = P(cc, alvos, umGolpe, teto || 30e6); return r.a === 'roletar' ? r.categoria + ':' + r.n + ':' + r.custo : r.a; };
    igual(passo(c([1, 2, 3], 'spawn', 2), [9], true), 'pokemon:0:1000000', nome + ': sem a espécie e com spawn, roleta a lista');
    igual(passo(c([1, 2, 3], 'spawn', 2, [3, 0, 0]), [9], true), 'escolher', nome + ': sem a espécie, para na terceira roletada da lista');
    igual(passo(c([1, 2, 3], 'spawn', 3, [3, 0, 0]), [9], true), 'pokemon:3:8000000', nome + ': com spawn de 3 estrelas, a lista vai até a quarta');
    igual(passo(c([1, 2, 3], 'defesa', 3, [2, 0, 0]), [9], true), 'escolher', nome + ': bônus que não rende, a lista para na segunda (o caso dela de 19/12: defesa de 3 estrelas)');
    igual(passo(c([1, 9, 3], 'defesa', 3), [9], true), 'bonus:0:1000000', nome + ': com a espécie e defesa, roleta o bônus');
    igual(passo(c([1, 9, 3], 'dano', 2, [0, 4, 0]), [9], true), 'escolher', nome + ': o bônus para na quarta roletada');
    igual(passo(c([1, 9, 3], 'dano', 1), [9], false), 'estrelas:0:1000000', nome + ': dano rende em caça de mais de um golpe');
    igual(passo(c([1, 9, 3], 'spawn', 1, [0, 0, 3]), [9], true), 'estrelas:3:8000000', nome + ': spawn de 1 estrela, as estrelas vão até a quarta');
    igual(passo(c([1, 9, 3], 'captura', 1, [0, 0, 3]), [9], true), 'escolher', nome + ': captura de 1 estrela para na terceira');
    igual(passo(c([1, 9, 3], 'spawn', 2), [9], true), 'estrelas:0:1000000', nome + ': spawn de 2 estrelas, uma roletada');
    igual(passo(c([1, 9, 3], 'spawn', 2, [0, 0, 1]), [9], true), 'escolher', nome + ': spawn de 2 estrelas depois de uma roletada, para (o caso que ela perguntou)');
    igual(passo(c([1, 9, 3], 'spawn', 3), [9], true), 'escolher', nome + ': spawn de 3 estrelas, não mexe');
    igual(passo(c([1, 9, 3], 'captura', 2), [9], true), 'escolher', nome + ': captura de 2 estrelas, não mexe');
    igual(passo(c([1, 2, 3], 'spawn', 2, [2, 0, 0]), [9], true, 6e6), 'escolher', nome + ': a roletada de 4 mi não cabe num teto de 6 mi com 3 mi já gastos');
    igual(passo(c([206, 162, 186], 'dano', 5), [], false), 'escolher', nome + ': 22/12 18h03, Vortek77 na Outland gastou 3 mi atrás de espécie que o Prey não tem; caça sem espécie no Prey não paga roletada');
    igual(passo(c([1, 2, 3], 'spawn', 2, [2, 0, 0]), [9], true, 7e6), 'pokemon:2:4000000', nome + ': cabe no teto de 7 mi');
  }
  igual(T.preyGasto({ n: [3, 0, 0] }), 7e6, 'gasto de três roletadas da lista: 1 + 2 + 4 mi, como no clique dela de 19/12');
  igual(X.preyGasto({ n: [4, 3, 3] }), 29e6, 'pior caso da regra: 15 + 7 + 7 mi');
});

caso('19/12 18h02, erro na Torre: a equipe montada tinha Slaking 2.365, Golem 2.351 e Camerupt 2.070 com a treinadora no 2.027; só o inicial e quem está até 5 níveis acima lutam', () => {
  const { T } = principal(1156);
  const blast = { id: 1, nome: 'Blastoise', level: 1981, starter: true, slot: 0, poder: 7755 }, tyr = { id: 2, nome: 'Tyranitar', level: 1902, slot: 3, poder: 8155 };
  const cam = { id: 3, nome: 'Camerupt', level: 2070, slot: 1, poder: 8000 }, sla = { id: 4, nome: 'Slaking', level: 2365, slot: 2, poder: 9000 }, gol = { id: 5, nome: 'Golem', level: 2351, slot: 4, poder: 8800 };
  const ven = { id: 6, nome: 'Venusaur', level: 2003, slot: null, poder: 7900 }, fraco = { id: 7, nome: 'Pidgey', level: 20, slot: null, poder: 10 }, naCasa = { id: 8, nome: 'Machamp', level: 2010, slot: null, poder: 9999 };
  igual([blast, tyr, cam, sla, gol, ven].map((p) => T.torrePodeLutar(p, 2027)).join(','), 'true,true,false,false,false,true', 'quem pode lutar com a treinadora no 2.027');
  igual(T.torrePodeLutar(Object.assign({}, cam, { level: 2032 }), 2027), true, 'no limite de 5 níveis, luta');
  const tr = T.torreTrocas([blast, cam, sla, tyr, gol], [blast, tyr, cam, sla, gol, ven, fraco, naCasa], 2027, [8]);
  igual(tr.map((t) => t.sai.nome + '>' + t.entra.nome + '@' + t.slot).join(','), 'Camerupt>Venusaur@1', 'troca um travado pelo Venusaur; o da casa e o de nível baixo ficam de fora');
});

caso('19/12 19h45 e 22h34, pedidos dela sobre a Torre: entrar sozinha uma vez por dia, defesa nos andares comuns e cura depois do chefe; a troca por vida saiu em 20/12 19h14 por decisão dela ("esse negócio do rodízio também, eu acho que não ajuda")', () => {
  const { T } = principal(1156);
  const info = { ligada: true, usadaHoje: false, ativa: false, tokens: 2 };
  igual(T.torreEntra(info, { ligada: true, alvo: 20 }), '', 'com 2 tokens, entra no alvo 20');
  contem(T.torreEntra(Object.assign({}, info, { tokens: 1 }), { ligada: true, alvo: 20 }), 'faltam Boss Tokens (tenho 1 e o alvo 20 custa 2)', 'sem token, não entra e diz quanto falta');
  contem(T.torreEntra(Object.assign({}, info, { usadaHoje: true }), { ligada: true, alvo: 10 }), 'já foi usada', 'uma entrada por dia');
  contem(T.torreEntra(info, { ligada: false, alvo: 10 }), 'desligada', 'desligada não entra');
  igual(T.torreOpcao('comum') + ',' + T.torreOpcao('lendario'), 'defesa,cura', 'defesa no andar comum, cura depois do chefe');
  const v = (id, hp) => ({ id, hp, max: 100 });
  igual(T.torreQuemLuta([v(1, 80), v(2, 100)], 1), 1, 'com 80% de vida, fica');
  igual(T.torreQuemLuta([v(1, 45), v(2, 100)], 1), 1, 'sem saber contra quem se luta, fica quem está, mesmo abaixo de metade (20/12 19h14: sem rodízio por vida)');
  igual(T.torreQuemLuta([v(1, 45), v(2, 50)], 1), 1, 'fica quem está');
  igual(T.torreQuemLuta([v(1, 0), v(2, 30), v(3, 60)], 1), 3, 'quem caiu sai para o mais inteiro');
  igual(T.torreQuemLuta([v(1, 0), v(2, 0)], 1), null, 'ninguém de pé');
  igual(T.comandoTorre('torre alvo 15'), true, 'alvo que não existe é recusado com mensagem');
  igual(T.comandoTorre('torre alvo 10'), true, 'alvo 10 aceito');
  contem(T.torreTexto(), 'alvo 10 (1 Boss Token)', 'o relatório mostra o alvo novo');
  igual(T.comandoTorre('torrefoo'), false, 'outro texto não é comando da Torre');
});

caso('19/12 18h02 a 18h27, subida dela à mão (alvo 30, caiu no 13): o monitor registra o andar a andar sem escolher nem trocar por ela', () => {
  const { T } = principal(1156);
  T.testePvp({ quando: Date.now(), e: { level: 2027, activeId: 1 }, todos: new Map(), time: [{ id: 1, nome: 'Blastoise', level: 1981, starter: true, slot: 0, maxHp: 52068 }, { id: 2, nome: 'Tyranitar', level: 1902, slot: 3, maxHp: 54924 }, { id: 4, nome: 'Slaking', level: 2365, slot: 2, maxHp: 97980 }] }, null);
  const ev = (o) => T.torreLer(JSON.stringify({ t: 'batalha', ev: [o] }));
  ev({ k: 'torreEntrou', alvo: 30, custo: 3, rotacao: 1, dia: '2026-12-20', andar: 1 });
  igual(T.torreEstado().manual, true, 'subida à mão: só registro');
  igual(T.torreEstado().vidas.map((x) => x.nome).join(','), 'Blastoise,Tyranitar', 'o Slaking travado não entra na conta de vida');
  ev({ k: 'ataque', por: 'selvagem', slot: 1, golpe: 'Tackle', dano: 100, hpAlvo: 20000 });
  ev({ k: 'morte', quem: 'selvagem', slot: 1, nome: 'Magcargo' });
  T.torreLer('{"t":"estado","estado":{"torre":{"andar":1,"alvo":30,"restam":0,"total":50,"escolha":{"tipo":"comum","ate":1}}}}');
  ev({ k: 'torreAndar', andar: 2, nivel: 40, tipo: 'comum', total: 50 });
  ev({ k: 'torreFim', dia: '2026-12-20', alvo: 30, andarMax: 13, motivo: 'derrota', tempoMs: 1480234, vitoria: false, resumo: { xp: 204411674, abates: 570, capturas: 6, chefes: 1, drops: 0 } });
  igual(T.torreEstado(), null, 'a subida fecha no torreFim');
  contem(T.torreTexto(), 'alvo 30, andar 13, derrota, 25 min, XP 204.411.674, 6 capturas, 1 chefe(s), 0 drop(s)', 'o resumo vai para o relatório');
  contem(T.torreDiarioTexto()[0], 'andar 1 (Nv 20, comum)', 'diário do andar 1');
  contem(T.torreDiarioTexto()[0], 'Magcargo ×1; lutou: Blastoise; abates 1; golpes dados 0; golpes sofridos 1 (dano total 100, médio 100, maior 100; por pokemon: Blastoise 100); golpes dos selvagens: Tackle ×1; vida no fim: Blastoise 38%, Tyranitar 100%', 'espécie vista, quem lutou, os golpes e a vida no fim do andar (20/12 16h29: ela pediu o máximo de dados)');
});

caso('20/12 18h12 a 18h52, primeira subida sozinha (andar 17) e pedido dela das 19h14: em todo andar luta quem tem a melhor troca de tipo contra os selvagens dele, sem rodízio por vida; o alvo fica em 20', () => {
  const { T } = principal(1156);
  T.torreCatalogo(new Map([[84, { nome: 'Doduo', tipos: ['normal', 'flying'] }], [85, { nome: 'Dodrio', tipos: ['normal', 'flying'] }], [829, { nome: 'Gossifleur', tipos: ['grass'] }], [223, { nome: 'Remoraid', tipos: ['water'] }]]));
  const v = (id, nome, tipos, hp) => ({ id, nome, tipos, hp, max: 100 });
  const eq = (c, t, ve, b, ca) => [v(1, 'Charizard', ['FIRE', 'FLYING'], c), v(2, 'Tyranitar', ['ROCK', 'DARK'], t), v(3, 'Venusaur', ['GRASS', 'POISON'], ve), v(4, 'Blastoise', ['WATER'], b), v(5, 'Camerupt', ['FIRE', 'GROUND'], ca)];
  igual(T.torreQuemLuta(eq(77, 100, 97, 100, 100), 3, [['Doduo', 'NORMAL', 'FLYING']]), 2, 'andar 11 (Doduo): sai o Venusaur, que perdeu 31.564 de vida ali, e entra o Tyranitar');
  igual([1, 3].includes(T.torreQuemLuta(eq(48, 47, 49, 48, 50), 5, [['Gossifleur', 'GRASS']])), true, 'andar 16 (Planta), todos perto de metade: vai o Charizard ou o Venusaur, que apanham um quarto; nunca o Tyranitar, que levou 19.550 ali');
  igual(T.torreQuemLuta(eq(48, 47, 49, 48, 50), 3, [['Gossifleur', 'GRASS']]), 3, 'e quem já é o melhor fica: sem rodízio');
  igual(T.torreQuemLuta(eq(35, 11, 32, 31, 33), 1, [['Remoraid', 'WATER']]), 3, 'andar 17 (Água): vai o Venusaur, não o Camerupt nem o Charizard');
  T.testePvp({ quando: Date.now(), e: { level: 2053, activeId: 3 }, todos: new Map(), time: [{ id: 3, nome: 'Venusaur', level: 2003, slot: 0, maxHp: 61500, tipos: ['GRASS', 'POISON'] }, { id: 2, nome: 'Tyranitar', level: 1908, slot: 3, maxHp: 55000, tipos: ['ROCK', 'DARK'] }] }, null);
  const ev = (o) => T.torreLer(JSON.stringify({ t: 'batalha', ev: [o] }));
  ev({ k: 'torreEntrou', alvo: 20, custo: 2, rotacao: 2, dia: '2026-12-21', andar: 1 });
  igual(T.torreEstado().equipe.join(', '), 'Venusaur Nv 2003, Tyranitar Nv 1908', 'a equipe que subiu fica gravada');
  ev({ k: 'torreAndar', andar: 11, nivel: 480, tipo: 'comum', total: 50 });
  T.torreLer('{"t":"campo","seq":1,"mobs":[{"s":1,"n":"Doduo","nv":480,"sh":0},{"s":2,"n":"Dodrio","nv":480,"sh":0},{"s":3,"n":"Doduo","nv":480,"sh":0}]}');
  igual(JSON.stringify(T.torreEstado().andares[1].inimigos), '[["Doduo","NORMAL","FLYING"],["Dodrio","NORMAL","FLYING"]]', 'as espécies do andar são lidas da primeira onda, com os tipos do catálogo');
  ev({ k: 'ataque', por: 'jogador', slot: 1, golpe: 'Vine Whip', dano: 5000, hpAlvo: 0 });
  igual(T.torreEstado().andares[1].lutou.join(), 'Venusaur', 'quem lutou fica gravado mesmo sem golpe sofrido (andares 4 e 5 de 20/12 saíram com "?")');
  T.comandoTorre('torre alvo 20');
  ev({ k: 'torreFim', dia: '2026-12-21', alvo: 20, andarMax: 17, motivo: 'derrota', tempoMs: 2340000, vitoria: false, resumo: { xp: 531722701, abates: 829, capturas: 8, chefes: 1, drops: 0 } });
  contem(T.torreTexto(), 'alvo 20 (2 Boss Token)', 'depois da derrota o alvo continua 20 (em 20/12 o bot tinha baixado para 10 sozinho)');
  contem(T.torreTexto(), 'Equipe: Venusaur Nv 2003, Tyranitar Nv 1908.', 'a equipe aparece no resumo');
  contem(T.torreDiarioTexto()[1], 'tipos lidos: Doduo NORMAL/FLYING, Dodrio NORMAL/FLYING; lutou: Venusaur', 'o diário mostra os tipos lidos e quem lutou');
});

caso('20/12 20h56, pedido dela ("pode deixar esse comando também para as equipes nas extras"), corrigido por ela às 21h00 ("a equipe nunca fica livre ... só trocar um dos 4 horríveis pelo que eu tô mandando upar"): "capivara equipe #código" põe no lugar livre ou no lugar do pior descartável da equipe', () => {
  const { X } = extra(5000);
  igual(X.equipeVaga([{ slot: 0 }, { slot: 1 }, { slot: 3 }]), 2, 'primeiro lugar livre da equipe');
  igual(X.equipeVaga([{ slot: 0 }, { slot: 1 }, { slot: 2 }, { slot: 3 }, { slot: 4 }]), -1, 'equipe cheia: sem lugar livre');
  X.S.activeId = 1;
  const eq = [{ id: 1, nome: 'Venusaur', starter: true, slot: 0, nota: 3.7, level: 1778 }, { id: 2, nome: 'Marshtomp', slot: 1, nota: 2.1, level: 40 }, { id: 3, nome: 'Marshtomp', slot: 2, nota: 1.4, level: 40 }, { id: 4, nome: 'Marshtomp', slot: 3, nota: 3.6, level: 40 }, { id: 5, nome: 'Marshtomp', slot: 4, nota: 5.2, level: 40, shiny: true }];
  igual(X.equipeSai(eq).id, 3, 'equipe cheia: sai o de menor nota entre os descartáveis; o inicial, o shiny e o de nota 3,5+ ficam');
  igual(X.equipeSai([eq[0], eq[3], eq[4]]), null, 'sem descartável na equipe, não tira ninguém');
  igual(X.equipeSai([{ id: 1, slot: 0, nota: 1.0, level: 40 }, { id: 9, slot: 1, nota: 2.0, level: 40 }]).id, 9, 'quem está lutando não sai, mesmo sendo o pior');
  igual(X.equipeVaga([]), 0, 'equipe vazia: lugar 0');
  const fs = require('fs'), mon = fs.readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8'), ext = fs.readFileSync(path.join(RAIZ, 'pokeidle-extra.user.js'), 'utf8');
  contem(mon, "publicarComando(nick, { a: 'equipe', pid: Number(me[2]), tirar: me[1] ? 1 : 0 });", 'a principal repassa o comando de equipe à extra');
  contem(ext, "if (a === 'equipe') return cmdEquipe(s, fim, nome, ap);", 'a extra atende o comando de equipe');
  contem(ext, "if (pid === Number(S.activeId)) return fim('não tiro o pokemon que está lutando'", 'quem está lutando não sai da equipe por comando');
});

caso('21/12 18h14, a Torre do dia não subiu: o jogo recusou o Centro com "em combate — espere 2.9s sem tomar nem dar dano" e a entrada com "torre.soDoCentro"; a entrada agora espera o Centro valer antes de pedir a Torre e tenta de novo', () => {
  const fs = require('fs'), mon = fs.readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  const corpo = mon.slice(mon.indexOf('  function torreEntrada('), mon.indexOf('  function torreAndarAtual('));
  contem(corpo, "if (!torreNoCentro()) { if (t >= (torreSub.centroLivreEm || 0) && t - centroEm >= 400) { centroEm = t; torreSub.centroLivreEm = t + 2000; pedirAoJogo({ t: 'centro.ir' }); } }", 'fora do Centro, só pede o Centro, na hora que o aviso do jogo indicar');
  contem(mon, "const falta = av.match(/espere ([\\d.,]+) ?s/); if (falta) torreSub.centroLivreEm = Date.now() + Math.round(parseFloat(falta[1].replace(',', '.')) * 1000) + 100;", '21/12 21h00, segunda falha ("espere 2.4s" durante 3 minutos com pedido de 2 em 2 s): o pedido seguinte sai quando o tempo do aviso acaba');
  igual(corpo.indexOf("t: 'torre.entrar'") > corpo.indexOf('else if (!equipeAte)'), true, 'a entrada na Torre só é pedida depois de o jogo mostrar o Centro e de a equipe estar arrumada');
  contem(corpo, "salvar('torreDia', ''); salvar('torreTentarEm', t + 10 * 60e3);", 'a falha não gasta o dia: tenta de novo em 10 minutos');
  contem(corpo, "resposta do jogo: \"' + torreSub.aviso", 'a mensagem de falha traz a resposta do jogo');
  igual(mon.includes('não confirmou em 1 minuto'), false, 'a fila cega de passos e a mensagem antiga saíram');
  const { T } = principal(1156);
  igual(typeof T.torreEntrada, 'function', 'a entrada tem um lugar só');
  igual(T.torreNoCentro(), false, 'sem o jogo mostrar o Centro, não está no Centro');
  igual(T.torreCacador([{ id: 7, nome: 'Charizard' }, { id: 9, nome: 'Blastoise', starter: true }], 7), 9, '21/12 21h30, ela: "O Blastoise sempre tem que ser o principal. Sempre." Depois da Torre volta a caçar o inicial, mesmo que outro estivesse em campo (o Charizard caçou a Gible por três horas)');
  igual(T.torreCacador([{ id: 7, nome: 'Charizard' }], 7), 7, 'sem inicial na equipe, volta quem estava');
  contem(mon, "if (texto.includes('\"noCentro\":true') || texto.includes('\"k\":\"centro\"')) torreSub.noCentro = true;", '21/12 21h15 ("Q merda vc fez?"): a conta ficou 15 minutos parada no Centro porque o bot olhava a caça atual; o sinal do Centro é noCentro no estado do jogo ou o evento centro');
});

caso('22/12 18h48, depois da Torre o Blastoise não voltou a campo ("pedi a troca duas vezes e o jogo não fez"). Decisões dela das 22h25 e 22h30: a troca de ativo não precisa do Centro e quem entrou na equipe para a subida fica nela', () => {
  const { T } = principal(1156), P = T.torreVoltaPasso;
  igual(P({ ativoOk: false, cacaOk: true }), 'ativo', 'o caso de 22/12: de volta à Gible com outro em campo, só pede o inicial ("para inverter qual é o Pokémon ativo, não precisa ir pro centro")');
  igual(P({ ativoOk: true, cacaOk: false }), 'caca', 'inicial em campo e conta fora da caça (parada no Centro, 21/12 21h15): pede a caça de antes');
  igual(P({ ativoOk: true, cacaOk: true }), 'feito', 'só se dá por feita com o inicial em campo na caça de antes (21/12 21h30)');
  const fs = require('fs'), mon = fs.readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  const corpo = mon.slice(mon.indexOf('  function torreVoltar('), mon.indexOf('  function torreComecar('));
  igual(/executar\(|centro\.ir|team\.move|lerConta/.test(corpo), false, 'a volta não vai ao Centro, não mexe na equipe e não confere pela conta inteira, que chega de 5 em 5 minutos');
  igual(mon.includes('torreSub.desfazer') || mon.includes('desfazer: trocas') || mon.includes('devolvida'), false, '22h30, ela: "não precisa sair depois ... no dia seguinte ele vai ter que voltar para a equipe da torre"; a devolução da equipe saiu do código');
  contem(corpo, "const outro = () => !!(v.ativo && !(estadoConta.ativo && estadoConta.ativo.id === Number(v.ativo)));", 'quem está em campo é conferido pelo que o jogo mostra lutando, o mesmo sinal do comando "ativo"');
  contem(corpo, "Resposta do jogo: \"' + torreSub.aviso", 'a mensagem de falha traz a resposta do jogo');
});

caso('23/12 22h10, ela sobre trocar de caça pelo Prey: "é pra ser uma coisa meramente matemática ... eu só vou tirar delas se for pra ter algo melhor". A conta, ainda em simulação', () => {
  const { T } = principal(1156), C = T.preyTrocaConta;
  const base = { kphAtual: 989, capAtual: 1.17, shinyAtual: 3000, kphNova: 989, capNova: 1.17, shinyNova: 3000 };
  igual(C(Object.assign({}, base, { bonus: 'dano', est: 5 })).troca, false, 'caça igual com Dano de 5 estrelas: não troca, Dano não soma para quem mata num golpe');
  igual(C(Object.assign({}, base, { bonus: 'captura', est: 1 })).troca, false, '23/12 18h: Capture de 1 estrela dá 3%, abaixo da margem de 5%: fica ("eu não vou trocar só porque tá na cartela")');
  igual(C(Object.assign({}, base, { bonus: 'captura', est: 4 })).troca, true, 'caça de mesmo valor com Capture de 4 estrelas (+12%): troca');
  igual(C(Object.assign({}, base, { kphNova: 800, bonus: 'spawn', est: 5 })).troca, false, 'caça com 19% menos abates não se paga nem com Spawn de 5 estrelas (+17%)');
  igual(C(Object.assign({}, base, { kphNova: 0, bonus: 'spawn', est: 5 })).troca, false, 'caça nunca medida na conta: não troca (escolha dela: só as já medidas)');
  igual(Math.round(100 * C(Object.assign({}, base, { shinyNova: 6000, bonus: 'dano', est: 1 })).razao), 200, 'a razão é valor contra valor: o dobro no shiny dá 200%');
  const mon = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8'), corpo = mon.slice(mon.indexOf('  function preyTrocaSimular('), mon.indexOf('  /* Regiões da cartela do Prey, igual nas quatro contas'));
  igual(/publicarComando|pedirAoJogo|enviar\(/.test(corpo), false, 'nesta versão a conta só vai para o relatório: não troca a caça nem manda mensagem');
});

caso('23/12 10h40, ela: "eu marquei na principal já. E pode fazer isso nas secundárias". As extras estavam com Johto + Hoenn; a extra marca a região da caça mais Kalos (a menor, 67 espécies) antes da roleta grátis', () => {
  const { X } = extra(5000), R = X.preyRegioesBoas;
  igual(JSON.stringify(R('hoenn', ['johto', 'hoenn'])), '["hoenn","kalos"]', 'CapivaraZen (Marshtomp) e CoxinhaFria (Beldum) em 23/12: sai Johto + Hoenn, entra Hoenn + Kalos');
  igual(R('hoenn', ['kalos', 'hoenn']), null, 'já marcado, em qualquer ordem: não pede de novo');
  igual(JSON.stringify(R('sinnoh', null)), '["sinnoh","kalos"]', 'sem nada marcado (vale todas): marca');
  igual(JSON.stringify(R('kalos', ['hoenn', 'kalos'])), '["kalos","alola"]', 'caça de Kalos: a segunda é Alola (86), a menor depois de Kalos');
  igual(R('outland', ['johto', 'hoenn']), null, 'Vortek77 na Outland: não tem espécie no Prey, não mexe nas regiões');
  igual(R(undefined, ['johto', 'hoenn']), null, 'sem saber a região da caça, não mexe');
  const { T } = principal(1156), casos = [['hoenn', ['johto', 'hoenn']], ['sinnoh', ['sinnoh', 'kalos']], ['johto', ['sinnoh', 'kalos']], ['kalos', null], ['outland', ['a', 'b']], [undefined, null]];
  for (const [r, at] of casos) igual(JSON.stringify(T.preyRegioesBoas(r, at)), JSON.stringify(R(r, at)), '13h34, ela: "o QI é igual na principal, é igual nas secundárias": a principal decide igual à extra para ' + r);
  igual(JSON.stringify(T.preyRegioesBoas('johto', ['sinnoh', 'kalos'])), '["johto","kalos"]', 'principal de volta à Larvitar (Johto) com Sinnoh + Kalos marcado: troca sozinha ("precisa conseguir mudar")');
  const mon = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  contem(mon, "if (regioes) { salvar('preyRegioesDia', dia); pedirAoJogo({ t: 'prey.regioes', cartela: 0, regioes });", 'na principal, o mesmo pedido, uma vez por dia, antes da roleta grátis');
  const fs = require('fs'), ex = fs.readFileSync(path.join(RAIZ, 'pokeidle-extra.user.js'), 'utf8');
  contem(ex, "if (regioes) { if (mandar({ t: 'prey.regioes', cartela: 0, regioes })) { M.preyRegioesDia = dia;", 'o pedido é o do clique dela de 19/12, uma vez por dia, antes da roleta grátis');
  contem(ex, "' | regiões do Prey: '", 'o relatório da extra mostra as regiões marcadas');
});

caso('22/12 09h14, a Vortek77 foi para a Outland com o seletor ainda na Outland 1 e ela teve de mudar à mão ("tudo que tem na principal é pra ter na porra das secundárias"): a extra põe o seletor na Outland mais alta que o nível libera', () => {
  const { X } = extra(5000);
  const tiers = [{ tier: 101, numero: 1, nivel: 150, mult: 1 }, { tier: 106, numero: 6, nivel: 1500, mult: 1.5 }, { tier: 107, numero: 7, nivel: 1800, mult: 1.65 }, { tier: 108, numero: 8, nivel: 2000, mult: 1.85 }];
  igual(X.outlandTierBom(tiers, 1619).numero, 6, 'Vortek77 no nível 1.619: Outland 6 (×1,5)');
  igual(X.outlandTierBom(tiers, 1800).numero, 7, 'ao chegar no 1.800 passa sozinha para a Outland 7');
  igual(X.outlandTierBom(tiers, 100), null, 'abaixo do nível 150 não há Outland');
  const fs = require('fs'), ext = fs.readFileSync(path.join(RAIZ, 'pokeidle-extra.user.js'), 'utf8');
  contem(ext, "if (!h || h.area !== 'outland' || !bom || !S.tier || bom.tier === S.tier || agora() - seletorEm < 60e3) return;", 'só mexe no seletor com a conta numa caça da Outland, e no máximo um pedido por minuto');
  contem(ext, "mandar({ t: 'outland.tier', tier: bom.tier });", 'o pedido é o mesmo da principal');
});

caso('22/12 09h21, pedido dela depois de comprar o Venusaur P5 de reforço ("manda os comandos aí pra já botar ele no time do PVP"; "eu não vou anunciar nenhum ainda dos que vão sair"): "pvp entra #código sai #código" troca no time e guarda quem sai, sem anúncio', () => {
  const fs = require('fs'), mon = fs.readFileSync(path.join(RAIZ, 'pokeidle-monitor.user.js'), 'utf8');
  contem(mon, "const mp = b.match(/^\\/?pvp entra #?(\\d{5,}) sai #?(\\d{5,})$/); if (mp) return comandoPvpTroca(Number(mp[1]), Number(mp[2]));", 'o comando existe');
  contem(mon, "trocarPvp(p, s, c, 'comando', 'troca pedida por você', null, true);", 'usa a mesma função de troca do time, valendo mesmo com o time travado');
  contem(mon, "if (origem === 'comando') return enviar(t + (ok && sai ? ' O ' + sai.nome + ' Nv ' + sai.level + ' fica guardado, sem anúncio.' : ''), true);", 'quem sai por comando não é anunciado');
  const corpo = mon.slice(mon.indexOf('  function trocarPvpCom('), mon.indexOf('  function trocarPvpCom(') + 3000);
  igual(corpo.indexOf("if (origem === 'comando')") < corpo.indexOf('planoVenda(sai'), true, 'a saída por comando para antes do plano de venda');
});

caso('20/12 09h02, reclamação dela: com a semana do PvP virada e ela em Platina, o painel seguia dizendo "Diamante III"; o painel mostra a liga que o jogo mandou por último', () => {
  const { T } = principal(1156);
  const rank = (tier, div, pontos, pos) => '{"t":"pvp","rank":{"tierId":"' + tier + '","divisaoNum":"' + div + '","pontos":' + pontos + ',"posicao":' + pos + ',"pico":' + pontos + ',"vitorias":1,"derrotas":1,"sequencia":0,"totalClassificados":9000}}';
  T.lerPvp(rank('diamante', 'III', 2400, 2597));
  igual(T.v3Painel().pvp.semana, 'Diamante III, 2.597º', 'semana fechada em Diamante III');
  T.lerPvp(rank('platina', 'II', 120, 5100));
  igual(T.v3Painel().pvp.semana, 'Platina II, 5.100º', 'depois da virada, com menos de 300 pontos, o painel já mostra Platina');
});

caso('20/12 16h09, reclamação dela: uns 45 sorteios perdidos de Boss Token barato num dia encheram a lista dos 200 sorteios; passam a ser só uma contagem do dia', () => {
  const { T } = principal(1156);
  const t = Date.parse('2026-12-20T15:00:00-03:00');
  let o = T.estoqueSorteioPerdido(null, 'estoque do boss', 1156, t);
  o = T.estoqueSorteioPerdido(o, 'estoque do boss', 543, t + 60e3);
  o = T.estoqueSorteioPerdido(o, 'estoque do boss', 0, t + 120e3);
  igual(JSON.stringify(o.vias['estoque do boss']), '{"n":3,"min":543,"max":1156}', 'conta os perdidos e guarda a faixa de participantes');
  igual(T.estoqueSorteioPerdido(o, 'estoque do boss', 800, t + 864e5).vias['estoque do boss'].n, 1, 'no dia seguinte a contagem recomeça');
});

caso('20/12 16h21, pedido dela ("o do boss a gente sabe até antes de começar o dia"; "qual que é o melhor Pokémon contra cada um"): no andar de chefe luta quem tem a melhor troca de tipo, pesada pela vida', () => {
  const { T } = principal(1156);
  igual(T.torreChefes(2, 10).map((c) => c[0]).join(), 'Regirock', 'rotação 2 (Hoenn), andar 10: Regirock');
  igual(T.torreChefes(2, 20).map((c) => c[0]).join(), 'Regice', 'rotação 2, andar 20: Regice');
  igual(T.torreChefes(1, 10).map((c) => c[0]).join() + '/' + T.torreChefes(1, 20).map((c) => c[0]).join(), 'Articuno/Zapdos', 'rotação 1 (Kanto e Johto), a da subida dela de 19/12');
  igual(T.torreChefes(5, 10).map((c) => c[0]).join(' e '), 'Tapu Koko e Zeraora', 'andar com dois chefes');
  igual(T.torreChefes(2, 7).length + T.torreChefes(9, 10).length, 0, 'andar comum ou rotação desconhecida: sem chefe');
  const rock = T.torreChefes(2, 10), gelo = T.torreChefes(2, 20);
  igual([['WATER'], ['GRASS', 'POISON'], ['ROCK', 'DARK']].map((t) => T.torreTroca(t, rock)).join(), '2,2,1', 'contra o Regirock: Blastoise 2, Venusaur 2 (Pedra bate normal em Planta e em Veneno), Tyranitar 1');
  igual([['WATER'], ['GRASS', 'POISON'], ['ROCK', 'DARK']].map((t) => T.torreTroca(t, gelo)).join(), '2,0.5,2', 'contra o Regice: Blastoise 2 (Gelo bate pela metade em Água), Venusaur 0,5, Tyranitar 2');
  const v = (id, tipos, hp) => ({ id, tipos, hp, max: 100 });
  const eq = [v(1, ['WATER'], 70), v(2, ['GRASS', 'POISON'], 70), v(3, ['ROCK', 'DARK'], 70)];
  igual(T.torreQuemLuta(eq, 3, rock), 1, 'Regirock com os três iguais de vida: sai o Tyranitar e entra o Blastoise (empatado com o Venusaur)');
  igual(T.torreQuemLuta(eq, 2, gelo), 1, 'Regice: sai o Venusaur, que apanha em dobro, e entra o Blastoise (empatado com o Tyranitar)');
  igual(T.torreQuemLuta([v(1, ['WATER'], 20), v(2, ['GRASS', 'POISON'], 70), v(3, ['ROCK', 'DARK'], 70)], 3, rock), 2, 'Blastoise com 20% de vida: vai o Venusaur');
  igual(T.torreQuemLuta([v(1, ['WATER'], 55), v(2, ['GRASS', 'POISON'], 50), v(3, ['ROCK', 'DARK'], 100)], 3, rock), 3, 'ganho menor que 15% (2 × 55% contra 1 × 100%) não tira o ativo');
  igual(T.torreQuemLuta([v(1, ['WATER'], 0), v(2, ['GRASS', 'POISON'], 0), v(3, ['ROCK', 'DARK'], 5)], 1, rock), 3, 'só um de pé: é ele');
  igual(T.torreQuemLuta(eq, 3, []), 3, 'sem espécie lida no andar: fica quem está');
  igual(T.torreQuemLuta([v(1, [], 70), v(2, undefined, 80)], 1, rock), 1, 'sem tipos lidos, a troca vale 1 para todos e decide a vida com a folga de 15%');
});

/* ---------- vigia 0.1.0: script novo, só leitura (28/12, pedido dela depois da regra de 27/12 e do ok da equipe aos itens A a G) ---------- */
caso('28/12 10h16, pedido dela ("começa do zero", "reescreva cada linha", "máximo de monitoramento possível e avisos no Telegram"): a vigia avisa captura boa, compra e venda no RMT, conta parada e bola baixa, e o arquivo não manda nada ao jogo', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const S = V.estadoNovo(), D = V.diagNovo(), t = 1.8e12, MIN = 60e3;
  V.interpretar(JSON.stringify({ t: 'welcome', estado: { nick: 'Vortek77', level: 1900, gold: 5e6, orbs: 5800, xp: 10, balls: { 3: 900 } } }), S, D, t);
  const a = V.interpretar(JSON.stringify({ t: 'batalha', ev: [
    { k: 'capturado', paraDepot: false, pokemon: { id: 77, nome: 'Magikarp', level: 1, potencia: 3, quality: 1.8, nota: 3.7, ivs: { hp: 20, atk: 21, def: 22, spAtk: 21, spDef: 22, speed: 21 } } },
    { k: 'capturado', pokemon: { id: 78, nome: 'Zubat', level: 20, potencia: 1, nota: 2.1 } },
    { k: 'marketComprado', id: 9, descricao: 'Shiny Dratini Nv 30', total: 1400, moeda: 'orb', sorteio: true, radar: { busca: 4, falta: 0 } },
    { k: 'marketVendido', descricao: 'Bicycle Fragment', bruto: 92, moeda: 'orb' }] }), S, D, t).map((x) => x.texto);
  igual(a.length, 3, 'captura de nota 3,7, compra e venda avisam; a captura de nota 2,1 não');
  igual(a[0], '🟢 Vortek77 capturou Magikarp Nv 1 (P3, Q 1,8, nota 3,7) #77. IVs 20/21/22/21/22/21 (HP/ATK/DEF/SP.ATK/SP.DEF/SPD). Foi para a Coleção.', 'texto da captura');
  igual(a[1], '🏆 Vortek77 comprou pelo Radar: Shiny Dratini Nv 30 por 1.400 Gemas (sorteio).\nEstá na conta. Essa busca do Radar se desligou.', 'texto da compra (editado em 31/12 09h46, pente fino pedido por ela: o evento real traz a marca do Radar; sem o achado guardado sai só a descrição do jogo)');
  igual(a[2], '💰 Vortek77 vendeu Bicycle Fragment por 92 Gemas.', 'texto da venda');
  igual(V.capturaMerece({ shiny: true, nota: 1 }), true, 'shiny sempre avisa');
  igual(V.capturaMerece({ potencia: 4, nota: 1 }, { paraDepot: true }), false, '29/12/2026 09h01, print dela ("Q merda é essa?"): P4 que foi para o Depot não avisa mais');
  igual(V.capturaMerece({ potencia: 5, nota: 1 }, { paraDepot: true }), true, 'P5 avisa');
  igual(V.capturaMerece({ potencia: 4 }, { paraDepot: false }), true, 'o que o Auto Coleção guardou avisa');
  igual(V.capturaMerece({ potencia: 3, nota: 3.49 }), false, 'P3 de nota 3,49 não avisa');
  V.interpretar(JSON.stringify({ t: 'estado', estado: { balls: { 3: 400 } } }), S, D, t + MIN);
  igual(V.problemas(S, t + MIN).map((x) => x.chave).join(','), 'bola', 'bola em uso abaixo de 500');
  S.msgEm = t + 25 * MIN;
  igual(V.problemas(S, t + 26 * MIN).map((x) => x.chave).join(','), 'parada,bola', '25 min sem XP com o jogo falando: conta parada');
  igual(V.problemas(S, t + 40 * MIN).map((x) => x.chave)[0], 'muda', '15 min sem mensagem: conexão');
  igual(V.interpretar('lixo', S, D, t).length, 0, 'texto que não é do jogo não quebra');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-vigia.user.js'), 'utf8');
  igual(/\.send\s*\(|sendOrig|shop\.buy|auto\.set/.test(fonte), false, 'nenhuma chamada solta de envio pela conexão do jogo');
  const pedidosNoArquivo = (fonte.match(/'(?:market|pvp|shop|auto|prey|torre|equipe|hunt|leilao|guild|pokemon|wiki|perfil|chat|bloqueio|aviso|cliente)\.[A-Za-z.]+'/g) || []).map((x) => x.slice(1, -1)).filter((x, i, l) => l.indexOf(x) === i).sort();
  igual(pedidosNoArquivo.join(','), V.LEITURAS.slice().sort().join(','), 'todo nome de pedido ao jogo escrito no arquivo está na lista de leituras (0.7.0)');
  igual((fonte.match(/enviarDoJogo\.call\(/g) || []).length, 2, 'o envio do jogo é chamado em dois lugares: o repasse do que o jogo envia e o pedido de leitura');
  igual(fonte.indexOf('if (!o || !pedidoDeLeitura(o) || !wsJogo') > 0, true, 'o pedido de leitura é conferido de novo na hora de sair');
  igual(fonte.indexOf('return enviarDoJogo.call(this, dado);') > 0, true, 'o que o jogo envia é repassado sem mudança');
  igual((fonte.match(/@connect\s+\S+/g) || []).map((x) => x.split(/\s+/)[1]).join(','), 'api.telegram.org,hc-ping.com,api.github.com,api.anthropic.com', 'as únicas saídas de rede são o Telegram, o Healthchecks, o GitHub e, desde 31/12 10h23 (pedido dela: "tem que arrumar esse negócio da IA"), a API da Anthropic para avaliar shiny anunciado');
});
/* ---------- vigia 0.2.0: sinal de vida do computador (28/12 10h32, pedido dela) ---------- */
caso('28/12 10h32, pedido dela ("se o computador de alguma forma caiu, desconectou, acabou a bateria ... isso daí tem que voltar a funcionar também"): o sinal ao Healthchecks só sai enquanto o jogo fala com a aba', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const t = 1.8e12, MIN = 60e3, S = V.estadoNovo();
  igual(V.sinalQuer(S, t, 0), false, 'antes da primeira mensagem do jogo não manda');
  S.msgEm = t - MIN;
  igual(V.sinalQuer(S, t, 0), true, 'jogo falando: manda');
  igual(V.sinalQuer(S, t, t - MIN), false, 'mandou há 1 min: espera');
  igual(V.sinalQuer(S, t + 6 * MIN, 0), false, 'jogo calado há mais de 5 min: para de mandar, e o Healthchecks avisa');
  igual(V.linkSinalOk('https://hc-ping.com/abc-123'), true, 'link do Healthchecks');
  igual(V.linkSinalOk('https://outro.com/abc'), false, 'outro endereço não entra');
});

/* ---------- vigia 0.3.0: o evento de captura mudou na v1.588.9 (diagnóstico dela de 28/12 11h24) ---------- */
caso('28/12 11h24, diagnóstico da principal: a captura chega sem nota e sem código, com "paraDepot" e "vendidoAuto"; a vigia avisa a que o Auto Coleção dela guardou e cala a que foi vendida sozinha', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const S = V.estadoNovo(), D = V.diagNovo(), t = 1.8e12; S.nick = 'biafontenelle';
  const real = { k: 'capturado', pokemon: { id: null, nome: 'Chimchar', level: 20, shiny: false, quality: 1.464, speciesId: 390, potencia: 1, ivs: { hp: 8, atk: 22, def: 23, spAtk: 6, spDef: 15, speed: 8 }, lookShiny: null }, levelSelvagem: 1000, paraDepot: true, vendidoAuto: 76769 };
  igual(V.interpretar(JSON.stringify({ t: 'batalha', ev: [real] }), S, D, t).length, 0, 'Chimchar comum vendido pelo Auto Venda: sem aviso');
  const boa = JSON.parse(JSON.stringify(real)); boa.paraDepot = false; delete boa.vendidoAuto;
  const a = V.interpretar(JSON.stringify({ t: 'batalha', ev: [boa, boa] }), S, D, t);
  igual(a.length, 2, 'duas capturas guardadas na Coleção na mesma mensagem: dois avisos');
  igual(a[0].chave === a[1].chave, false, 'sem código do pokemon, cada captura ainda tem chave própria');
  igual(a[0].texto, '🟢 biafontenelle capturou Chimchar Nv 20 (P1, Q 1,464). IVs 8/22/23/6/15/8 (HP/ATK/DEF/SP.ATK/SP.DEF/SPD). Foi para a Coleção.', 'texto sem nota e sem código');
  V.interpretar('{"t":"mercado.radar","x":1}', S, D, t); V.interpretar('{"t":"chat","texto":"oi"}', S, D, t); V.interpretar('{"t":"estado","estado":{"orbs":5,"passe":{}}}', S, D, t);
  igual(D.porTipo['mercado.radar'].length, 1, 'tipo novo de mensagem fica com amostra no diagnóstico');
  V.interpretar('{"t":"market","aba":"itens","x":1}', S, D, t); V.interpretar('{"t":"market","aba":"itens","x":2}', S, D, t); V.interpretar('{"t":"market","aba":"itens","x":3}', S, D, t); V.interpretar('{"t":"market","aba":"meus","x":4}', S, D, t);
  igual(D.porTipo['market:itens'].length + '/' + D.porTipo['market:meus'].length, '2/1', 'as telas do Mercado ficam com amostra por aba (28/12 21h: só as duas primeiras ficavam)');
  igual(D.porTipo.chat, undefined, 'conversa do chat não é guardada');
  igual(Object.keys(D.chaves.estado).join(','), 't,estado,estado.orbs,estado.passe', 'do estado ficam só os nomes dos campos');
  igual(JSON.parse(V.diagnosticoTxt(S, D, t)).estado.orbs, 5, 'o diagnóstico leva o saldo lido');
});

/* ---------- vigia 0.4.0: Radar, retrato do estado e PvP do mês (formatos do diagnóstico de 28/12 17h34) ---------- */
caso('28/12 18h09, pedido dela ("pegar tudo, analisar os preços do mercado, leitura de mercado"), primeira parte: achado do Radar vira aviso com a ficha, o estado da conta vira retrato para o relatório e o que o jogo envia só é contado', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const S = V.estadoNovo(), D = V.diagNovo(), t = 1.8e12;
  V.interpretar(JSON.stringify({ t: 'welcome', estado: { nick: 'biafontenelle', orbs: 11147, items: { bossToken: 3 }, pokedex: { a: 1 }, pokemons: [{ id: 1, nome: 'Zubat', nota: 2 }, { id: 2, nome: 'Larvitar', shiny: true, nota: 6.1 }, { id: 3, nome: 'Magikarp', potencia: 3, nota: 3.7 }] } }), S, D, t);
  const real = '{"t":"mercado.radar","achados":[{"id":4631316,"tipo":"pokemon","preco":4,"moeda":"orb","compravelEm":1798477791618,"ficha":{"nome":"Nincada","level":40,"shiny":true,"speciesId":290,"quality":1.092,"potencia":1,"nota":5.137,"ivs":{"hp":24,"atk":27,"def":19,"spAtk":15,"spDef":21,"speed":21}},"compra":true}],"mais":0}';
  const a = V.interpretar(real, S, D, t);
  igual(a.length, 0, '0.8.2, pedido dela de 28/12 22h27 ("eu não quero que avise se não tiver ganho"): achado do Radar não vai para o Telegram');
  V.interpretar(real, S, D, t);
  igual(S.radarLog.length, 1, 'o achado fica no registro, uma vez só');
  V.interpretar(JSON.stringify({ t: 'batalha', ev: [{ k: 'mktSorteio', id: 4631316, fase: 'entrou', total: 37 }] }), S, D, t);
  V.interpretar(JSON.stringify({ t: 'batalha', ev: [{ k: 'mktSorteio', id: 4631316, fase: 'fim', perdeu: true, total: 41 }] }), S, D, t);
  S.retrato = S.retrato || {};
  igual(/Shiny Nincada Nv 40 \(P1, Q 1,092, nota 5,14\) IVs 24\/27\/19\/15\/21\/21 a 4 Gemas; entrou no sorteio, 41 participantes, perdeu/.test(V.relatorioTxt(S, t)), true, 'o relatório traz o ativo, o preço, os participantes e o resultado do sorteio');
  igual(V.textoRadar('biafontenelle', JSON.parse(real).achados[0]), '🎯 Radar da biafontenelle achou: Shiny Nincada Nv 40 (P1, Q 1,092, nota 5,14) por 4 Gemas. IVs 24/27/19/15/21/21 (HP/ATK/DEF/SP.ATK/SP.DEF/SPD). O jogo entrou no sorteio por você; se comprar, me avise antes de mexer nele.', 'o texto do achado segue existindo para o registro');
  igual(/só avisa/.test(V.textoRadar('x', { id: 1, tipo: 'item', nome: 'Boss Token', preco: 5e7, moeda: 'gold', compra: false })), true, 'busca sem compra: a compra é dela');
  V.interpretar(JSON.stringify({ t: 'estado', estado: { orbs: 11000, pkMud: [{ id: 9 }] } }), S, D, t);
  const r = JSON.parse(V.retratoTxt(S, t));
  igual(r.estado.orbs, 11000, 'o retrato segue o saldo');
  igual(r.estado.items.bossToken, 3, 'a mochila fica no retrato');
  igual(r.estado.pokedex, undefined, 'a Pokedex não vai');
  igual(r.pokemonsTotal + '/' + r.pokemonsGuardados, '3/2', 'da coleção vão o shiny e a nota 3,5+; o resto vira contagem');
  V.interpretar('{"t":"pvpMensal","mes":"2027-01","fimEm":5,"pool":919688,"faixas":[],"eu":{"pos":null,"pontos":2245,"vitorias":551,"derrotas":528},"tabela":{"total":2500,"linhas":[]}}', S, D, t);
  igual(JSON.parse(V.retratoTxt(S, t)).pvpMensal.eu.pontos, 2245, 'os pontos do mês vão no retrato');
  V.olharSaida(D, '{"t":"mercado.listar","aba":"pokemon"}'); V.olharSaida(D, '{"t":"chat","texto":"segredo"}');
  igual(D.saida['mercado.listar'] + '/' + D.saida.chat, '1/1', 'conta o que o jogo envia');
  igual(D.saidaAmostra.chat, undefined, 'texto de chat que ela escreve não é guardado');
});

/* ---------- vigia 0.4.1: o código da sessão não pode ir para o diagnóstico (28/12 18h17, erro da 0.4.0) ---------- */
caso('28/12 18h17, erro da vigia 0.4.0: a mensagem de entrada do jogo ("hello"), com o código da sessão dela, foi parar no diagnóstico gravado no repositório privado; a entrada não é mais guardada e campo com cara de segredo sai trocado', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const S = V.estadoNovo(), D = V.diagNovo(), t = 1.8e12;
  V.olharSaida(D, '{"t":"hello","nick":"x","token":"eyJabcdefghijklmnopqrstuvwxyz.abc.def","dispositivo":"61ea-1"}');
  igual(D.saida.hello, 1, 'a entrada é contada');
  igual(D.saidaAmostra.hello, undefined, 'e não é guardada');
  V.olharSaida(D, '{"t":"mercado.ver","token":"abc123","pagina":2,"x":"eyJabcdefghijklmnopqrstuvwxyz0123.zz"}');
  igual(D.saidaAmostra['mercado.ver'][0], '{"t":"mercado.ver","token":"[oculto]","pagina":2,"x":"[oculto]"}', 'segredo em outro pedido sai trocado');
  V.interpretar('{"t":"sessao.nova","authToken":"zzz","ok":true}', S, D, t);
  igual(D.porTipo['sessao.nova'][0], '{"t":"sessao.nova","authToken":"[oculto]","ok":true}', 'e também no que o jogo manda');
  V.interpretar(JSON.stringify({ t: 'welcome', estado: { nick: 'x', kyc: { doc: '1' }, orbs: 1 } }), S, D, t);
  igual(JSON.parse(V.retratoTxt(S, t)).estado.kyc, undefined, 'dados de verificação de identidade não vão para o retrato');
  igual(/eyJ|61ea/.test(V.diagnosticoTxt(S, D, t)), false, 'nada de sessão nem de aparelho no diagnóstico');
});

/* ---------- vigia 0.5.0: comando "exportar" pelo Telegram (28/12 19h28, pedido dela) ---------- */
caso('28/12 19h28, pedido dela ("não tá funcionando o comando exportar tudo no telegram?"): "exportar" no chat dela faz cada conta gravar o relatório; mensagem de outro chat não vale e as quatro contas dividem a fila sem uma tirar a mensagem da outra', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const agoraS = 1800000000, msg = (id, texto, idade, chat) => ({ update_id: id, message: { date: agoraS - idade, chat: { id: chat || 1451127393 }, text: texto } });
  const fila = [msg(10, 'oi', 500), msg(11, 'exportar tudo', 30), msg(12, 'Exportar', 10, 999), msg(13, 'quero exportar', 5), msg(14, '/relatório', 3)];
  const p = V.comandosNovos(fila, null, agoraS, '1451127393');
  igual(p.pedidos.length + '/' + p.visto, '0/14', 'na primeira leitura só marca até onde já leu, sem obedecer mensagem velha');
  const c = V.comandosNovos(fila, 10, agoraS, '1451127393');
  igual(c.pedidos.map((x) => x.id).join(','), '11,14', '"exportar tudo" e "/relatório" valem; outro chat e frase solta não');
  igual(c.visto, 14, 'não obedece duas vezes');
  igual(c.confirmar, 11, 'só tira da fila o que tem mais de 2 minutos');
  igual(V.comandosNovos(fila, 14, agoraS, '1451127393').pedidos.length, 0, 'nada novo, nada a fazer');
  igual(V.comandosNovos([msg(20, 'exportar', 10)], 14, agoraS, '1451127393').confirmar, null, 'mensagem nova fica na fila para as outras contas');
});

/* ---------- vigia 0.6.0: uma resposta só para o "exportar" (28/12 20h35, pedido dela) ---------- */
caso('28/12 20h35, pedido dela ("eu não quero que fique mandando individualmente"; "aparecia um checkzinho verde falando relatórios salvos"): só a principal responde, com o resultado das 4 contas numa mensagem', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const t = new Date(2026, 11, 28, 20, 24).getTime(), MIN = 60e3;
  igual(V.resumoExportar({ biafontenelle: t + 5e3, CapivaraZen: t + 9e3, CoxinhaFria: t + 20e3, Vortek77: t + 4e3 }, t), '✅ Relatórios das 4 contas no GitHub.', 'as quatro gravaram depois do pedido');
  igual(V.resumoExportar({ biafontenelle: t + 5e3, CapivaraZen: t - 11 * MIN, CoxinhaFria: null, Vortek77: t + 4e3 }, t), '⚠️ Relatórios no GitHub: 2 de 4. Faltou CapivaraZen (último às 20h13), CoxinhaFria (nunca gravou). Elas gravam sozinhas a cada 15 minutos; se a hora estiver velha, confira se a aba está aberta.', 'o caso de 28/12 20h24: duas contas não gravaram; 29/12 14h15: o texto não manda mais conferir a versão, porque as extras não precisam da mesma da principal');
  const fonte = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-vigia.user.js'), 'utf8');
  igual(fonte.indexOf("if (S.nick !== PRINCIPAL) return;") > 0, true, 'as extras gravam caladas');
});

/* ---------- vigia 0.7.0: leitura do Mercado e do ranking, preço sugerido, tetos do Radar e lembretes (28/12, pedidos dela das 10h01, 10h18, 18h09 e 21h09) ---------- */
caso('28/12 18h09 e 21h09, pedido dela ("analisar os preços do mercado, leitura de mercado"; "se você já tem o formato da versão antiga, é para utilizar"): a vigia só pede telas de leitura, guarda as vendas, sugere preço com os detalhes e avisa teto sem folga, item novo, compra do Radar, saída do top 2.000, relógio do PvP e Passe', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const H = 3600e3, MIN = 60e3, t = new Date(2026, 11, 28, 15, 0).getTime();
  igual(V.pedidoDeLeitura({ t: 'market.historicoGlobal', pagina: 0, seq: 900001, tipo: 'pokemon', moeda: 'orb' }), true, 'Tabela de preços: leitura');
  igual(V.pedidoDeLeitura({ t: 'pvp.mensal', pagina: 19 }), true, 'ranking do mês: leitura');
  for (const ruim of [{ t: 'market.comprar', id: 1 }, { t: 'market.criar' }, { t: 'market.cancelar', id: 1 }, { t: 'pvp.time.salvar' }, { t: 'market.meus', id: 5 }, { t: 'market.itens', preco: 1 }, null, 'market.meus'])
    igual(V.pedidoDeLeitura(ruim), false, 'não sai: ' + JSON.stringify(ruim));
  igual(V.agendaLeitura('Vortek77', t, {}).map((x) => x.chave).join(','), 'itens,meus,minhas', 'a extra lê só o dela e o resumo dos fragmentos');
  igual(V.agendaLeitura('biafontenelle', t, {}).map((x) => x.chave).join(','), 'itens,meus,minhas,vendas,pvp,economia', 'a principal também lê a Tabela de preços e o ranking; a lista de anúncios nasce desligada (0.8.1, cláusula de má-fé dos Termos de 28/12)');
  igual(V.agendaLeitura('biafontenelle', t, {}, true).map((x) => x.chave).join(','), 'itens,meus,minhas,vendas,pvp,economia,lista,feed', 'com o aviso de pechincha ligado por ela, a principal lê também a lista e os anúncios novos (30/12/2026 21h25, decisão dela: o reforço de PvP passa a sair da lista de shiny, sem pedido próprio)');
  igual(V.agendaLeitura('Vortek77', t, {}, true).map((x) => x.chave).join(','), 'itens,meus,minhas', 'a extra nunca lê a lista');
  igual(V.agendaLeitura('biafontenelle', t, { itens: t - MIN, meus: t - MIN, minhas: t - MIN, vendas: t - 2 * MIN, pvp: t - MIN, lista: t - MIN, economia: t - MIN, feed: t - 5e3 }).length, 0, 'dentro do intervalo não pede de novo');
  const S = V.estadoNovo(), D = V.diagNovo();
  V.interpretar(JSON.stringify({ t: 'welcome', itensNossos: [{ id: 70013, nome: 'Bicycle Fragment' }], estado: { nick: 'biafontenelle', orbs: 11147, items: { 70013: 1, 70000: 6 }, passe: { ultimo: 20815, degrau: 20 }, pvp: { pontos: 2350, partidas: 1179, vitorias: 598, derrotas: 581, sequencia: 1, tierId: 'diamante', divisaoNum: 'III', decaiEm: t + 2 * H },
    automation: { radar: { on: true, buscas: [{ id: 1, on: false, tipo: 'item', moeda: 'gold', precoGold: 55000000, itemId: 70000, compradas: 6 }, { id: 2, on: true, tipo: 'pokemon', moeda: 'orb', precoOrb: 300, soShiny: true, comprar: 2 }, { id: 3, on: true, tipo: 'pokemon', moeda: 'orb', precoOrb: 1500, busca: '+larvitar', soShiny: true, notaMin: 6, ivAtkMin: 11, comprar: 1 }] } } } }), S, D, t);
  igual(V.interpretar('{"t":"market","aba":"itens","resumo":{"70013":{"anuncios":476,"unidades":784,"minGold":705800000,"minOrb":105},"70017":{"anuncios":125,"unidades":217,"minOrb":395},"70018":{"anuncios":2862,"minOrb":4}},"medias":{"70013":{"orb":{"media":92,"unidades":19461}},"70017":{"orb":{"media":423,"unidades":1306}}}}', S, D, t).length, 0, 'o resumo dos itens não avisa nada sozinho');
  igual(V.conselhoItem(S, 70013, 1).texto, '1 Bicycle Fragment: média de 7 dias 92 Gemas. Anunciar a 92. Não li os anúncios deste item; o menor anúncio aberto (105) não serve de preço. Olhe o bloco de anúncios liberados na primeira página.', 'conselho de item com as duas referências (formato real de 28/12 21h10; editado em 29/12 22h13, decisão dela: sem a leitura dos anúncios do item o texto avisa que o menor anúncio não separa os da retenção; 22h34, ela: o menor anúncio nunca é o preço, é por ele que manipulam o mercado)');
  const drop = V.interpretar(JSON.stringify({ t: 'estado', estado: { items: { 70013: 2, 70018: 9 } } }), S, D, t);
  igual(drop.length, 1, 'fragmento novo que vale 30 Gemas ou mais avisa; o de 4 Gemas não');
  igual(drop[0].texto, '📦 biafontenelle: entrou Bicycle Fragment na mochila (tem 2).\nAnunciar a 92 Gemas (média de 7 dias; os anúncios deste item não foram lidos).', 'texto do item novo (editado em 31/12 09h46, pente fino pedido por ela: duas linhas, o que entrou e o preço)');
  const comprou = V.interpretar(JSON.stringify({ t: 'estado', estado: { automation: { radar: { on: true, buscas: [{ id: 1, on: false, tipo: 'item', moeda: 'gold', precoGold: 55000000, itemId: 70000, compradas: 6 }, { id: 2, on: true, tipo: 'pokemon', moeda: 'orb', precoOrb: 300, soShiny: true, comprar: 2, compradas: 1 }, { id: 3, on: true, tipo: 'pokemon', moeda: 'orb', precoOrb: 1500, busca: '+larvitar', soShiny: true, notaMin: 6, ivAtkMin: 11, comprar: 1 }] } } } }), S, D, t);
  igual(comprou.length, 0, 'editado em 31/12 09h46 (ela: "a compra não foi notificada, chegou 2 mensagens estranhas"): o contador da busca não avisa mais; a compra do Radar tem uma mensagem só, a do evento do jogo');
  const venda = (id, nome, nota, bruto, atk, extra) => Object.assign({ id, descricao: nome, tipo: 'pokemon', moeda: 'orb', bruto, vendedor: 'a' + id, comprador: 'b' + id, em: t - H, pokemonId: id, ficha: { nome, nota, level: 20, shiny: true, quality: 1.2, potencia: 1, ivs: { hp: 9, atk, def: 9, spAtk: 9, spDef: 9, speed: 9 } } }, extra || {});
  const pagina = [venda(1, 'Larvitar', 6.1, 5500, 25), venda(2, 'Pupitar', 6.3, 2200, 9), venda(3, 'Tyranitar', 6.0, 2978, 12), venda(4, 'Larvitar', 6.2, 3500, 22), venda(5, 'Tyranitar', 6.6, 9000, 30), venda(6, 'Larvitar', 6.4, 6500, 15), venda(7, 'Larvitar', 6.2, 8000, 18),
    { id: 8, descricao: '26× Earth Stone', tipo: 'item', moeda: 'gold', bruto: 1533168, em: t, ficha: null }, venda(9, 'Furious Scizor', 3.58, 4, 20, { ficha: { nome: 'Furious Scizor', nota: 3.58, level: 100, shiny: false, quality: 1.767, potencia: 2, ivs: { hp: 26, atk: 20, def: 8, spAtk: 32, spDef: 4, speed: 25 } } }), venda(10, 'Zubat', 2.0, 1, 5, { ficha: { nome: 'Zubat', nota: 2, shiny: false, potencia: 1 } })];
  V.interpretar(JSON.stringify({ t: 'market', aba: 'historicoGlobal', pagina: 0, porPagina: 30, temMais: true, linhas: pagina }), S, D, t);
  igual(S.vendas.length, 8, 'ficam as vendas em Gemas de shiny e de nota 3,5+; item em Coins e comum de nota 2 não');
  igual(S.pedirMais, 1, 'página inteira de vendas novas: pede a seguinte');
  V.interpretar(JSON.stringify({ t: 'market', aba: 'historicoGlobal', pagina: 0, temMais: true, linhas: pagina }), S, D, t); 
  igual(S.vendas.length, 8, 'a mesma venda não entra duas vezes');
  igual(V.textoPreco(V.precoSugerido(S.vendas, { nome: 'Larvitar', nota: 6.2, shiny: true, level: 20 }, t)), 'menos de 5 vendas parecidas na base: sem preço sugerido', 'com 4 Larvitar parecidos ainda não sugere');
  V.interpretar(JSON.stringify({ t: 'market', aba: 'historicoGlobal', pagina: 1, temMais: false, linhas: [venda(11, 'Larvitar', 6.0, 4500, 28), venda(12, 'Larvitar', 6.5, 7000, 26)] }), S, D, t);
  igual(V.textoPreco(V.precoSugerido(S.vendas, { nome: 'Larvitar', nota: 6.2, shiny: true, level: 20 }, t)), '6 vendas parecidas em 7 dias, de 4.500 a 7.000, mediana 6.500 Gemas', 'preço sugerido com a base e a faixa');
  igual(V.precoSugerido(S.vendas, { nome: 'Larvitar', nota: 6.2, shiny: true, level: 1943 }, t), null, '0.8.0: pokemon de nível 1943 não é comparado com venda de nível 20 (erro visto em 28/12 22h02)');
  const anuncio = (preco) => ({ id: 900 + preco, tipo: 'pokemon', moeda: 'orb', estado: 'aberto', preco, vendedor: 'alguem', compravelEm: t, ficha: { nome: 'Larvitar', nota: 6.3, level: 20, shiny: true, quality: 1.3, potencia: 1, ivs: { hp: 9, atk: 20, def: 9, spAtk: 9, spDef: 9, speed: 9 } } });
  igual(V.interpretar(JSON.stringify({ t: 'market', aba: 'vitrine', total: 2, pagina: 0, linhas: [anuncio(2000), anuncio(2900)] }), S, D, t).length, 0, '29/12 16h24, ela ("os avisos pra eu comprar é só de Shiny" e pelo modelo): vendas parecidas não geram mais aviso de compra; sem o modelo de shiny carregado, nada é mandado');
  igual(V.pedidoDeLeitura({ t: 'market.listar', tipo: 'pokemon', moeda: 'orb', busca: '', ordem: 'caros', criterios: [], elementos: [], tiposUnidos: true, categoria: '', soShiny: true, notaMin: '6', precoMax: '3000' }), true, 'o pedido da lista de shiny é leitura');
  igual(V.tetosRadar(S, t).length, 0, 'teto de 1.500 com a segunda venda mais barata (ATK 11+) a 3.500: tem folga');
  V.interpretar(JSON.stringify({ t: 'market', aba: 'historicoGlobal', pagina: 0, temMais: false, linhas: [venda(13, 'Larvitar', 6.0, 1500, 14), venda(14, 'Pupitar', 6.1, 1600, 13)] }), S, D, t);
  const teto = V.tetosRadar(S, t);
  igual(teto.length, 1, 'duas vendas da classe a 1.500 e 1.600: o teto de 1.500 ficou sem folga');
  igual(/busca "Família de Larvitar shiny, nota 6\+, IV de ATK 11\+ até 1\.500 Gemas": se o Radar comprar no teto de 1\.500, a revenda no pior caso quase não dá lucro\. Em 7 dias foram 10 vendas dessa classe: a segunda mais barata saiu a 1\.600 \(1\.440 líquidos\) e a mediana foi [\d.]+\. Só precisa mexer se quiser mais margem: baixar o teto\./.test(teto[0].texto), true, 'texto do teto com a conta (31/12/2026 07h41, ela: "não entendi essas mensagens"; reescrito para dizer o que significa)');
  S.itensMercado.medias[70017].orb.media = 372;
  /* editado em 02/01/2027 12h19, decisão dela: o aviso do piso segue o teto da busca, não mais o número fixo de 380. */
  igual(/Fragmento de Ovo Shiny está em 372 Gemas \(média de 7 dias 372\) e rende 316 líquidos\. O teto de 300 ficou sem folga/.test(V.tetosRadar(S, t).map((x) => x.texto).join(' ')), true, 'piso: fragmento a 372 rende 316, menos de 10% acima do teto de 300: avisa');
  const buscaPiso = S.retrato.automation.radar.buscas.find((b) => b.tipo === 'pokemon' && !b.busca), tetoAntes = buscaPiso.precoOrb;
  buscaPiso.precoOrb = 250;
  igual(/Fragmento de Ovo Shiny/.test(V.tetosRadar(S, t).map((x) => x.texto).join(' ')), false, 'erro de 02/01/2027 12h00: com o teto já em 250 e o fragmento a 372 (316 líquidos), não avisa mais');
  S.itensMercado.medias[70017].orb.media = 320;
  igual(/rende 272 líquidos\. O teto de 250 ficou sem folga.*o teto seria 240\./.test(V.tetosRadar(S, t).map((x) => x.texto).join(' ')), true, 'fragmento a 320 (272 líquidos) encosta no teto de 250: avisa e diz o teto que devolve a folga');
  buscaPiso.precoOrb = tetoAntes; S.itensMercado.medias[70017].orb.media = 372;
  igual(V.interpretar(JSON.stringify({ t: 'market', aba: 'historico', linhas: [{ id: 50, descricao: 'Charizard Nv 1532', bruto: 199, moeda: 'orb', comprador: 'fulano' }] }), S, D, t).length, 0, 'a primeira leitura das minhas vendas só marca o ponto');
  igual(V.interpretar(JSON.stringify({ t: 'market', aba: 'historico', linhas: [{ id: 51, descricao: 'Bicycle Fragment', bruto: 104, moeda: 'orb', comprador: 'beltrano' }, { id: 50, descricao: 'Charizard Nv 1532', bruto: 199, moeda: 'orb' }] }), S, D, t).map((x) => x.texto).join('|'), '💰 biafontenelle vendeu Bicycle Fragment por 104 Gemas para beltrano.', 'venda nova avisa uma vez');
  const mensal = (pagina, linhas) => JSON.stringify({ t: 'pvpMensal', mes: '2027-01', fimEm: t + 30 * 24 * H, pool: 1035040, partidasMin: 10, faixas: [], eu: { pos: null, pontos: S.pvpPontosTeste, partidas: 1178, vitorias: 597, derrotas: 581 }, tabela: { pagina, porPagina: 100, total: 2500, linhas } });
  S.pvpPontosTeste = 2341;
  igual(V.interpretar(mensal(19, [[1999, 1999, 'x', 2400, 1, 1, 2, ''], [2000, 2000, 'y', 2398, 1, 1, 2, '']]), S, D, t).length, 0, 'primeira leitura do corte: só anota (fora, folga de 57)');
  igual(S.pvpMensal.corte.pontos + '/' + S.pvpDentro, '2398/false', 'corte do 2.000º lido da página 19');
  S.pvpPontosTeste = 2410;
  igual(V.interpretar(mensal(0, [[1, 1, 'aXt', 3156, 555, 359, 914, '']]), S, D, t + MIN).map((x) => x.texto).join('|'), '🏆 PvP Mensal: você ENTROU no top 2.000. 2.410 pontos contra 2.398 do 2.000º (folga de +12).', 'entrou no top 2.000');
  const p1 = V.problemas(S, t).map((x) => x.chave.replace(/_.*/, ''));
  igual(p1.indexOf('pvprelogio') >= 0, true, 'relógio de inatividade a 2 h: avisa');
  igual(p1.indexOf('passe20815') >= 0, false, 'Passe resgatado hoje: não lembra');
  S.retrato.passe.ultimo = 20814;
  igual(V.problemas(S, t).some((x) => /^passe/.test(x.chave)), false, 'às 15h ainda não lembra do Passe');
  igual(V.problemas(S, new Date(2026, 11, 28, 21, 30).getTime()).filter((x) => /^passe/.test(x.chave)).map((x) => x.texto).join(''), '📅 biafontenelle: o prêmio do Passe de hoje ainda não foi resgatado. O dia vira à meia-noite.', 'às 21h30 lembra do Passe não resgatado');
  const rel = V.relatorioTxt(S, t);
  for (const pedaco of ['== PvP', 'folga 12', '== Radar do RMT', 'ligada: Família de Larvitar shiny, nota 6+, IV de ATK 11+ até 1.500 Gemas, compra 1', '== Mochila que tem preço no Mercado', '2 Bicycle Fragment: média de 7 dias 92 Gemas. Anunciar a 92.', 'Base de vendas em Gemas'])
    igual(rel.indexOf(pedaco) >= 0, true, 'o relatório traz: ' + pedaco);
});

caso('29/12 09h45, pedido dela de 28/12 22h41 ("guarde essa informação diária ... se os itens da Outland estão chegando no teto"; "ver tendência"): a vigia lê a tela Wiki, Estatísticas só na principal e guarda um diário por dia', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const t = Date.UTC(2026, 11, 29, 12, 45), S = V.estadoNovo(), D = V.diagNovo();
  igual(V.pedidoDeLeitura({ t: 'wiki.economia' }), true, 'o pedido da tela de Estatísticas é leitura');
  igual(V.pedidoDeLeitura({ t: 'wiki.economia', comprar: 1 }), false, 'com campo a mais não passa');
  V.interpretar('{"t":"tetosDoDia","faltaMs":51382554,"tetos":[{"itemId":70017,"hoje":189,"teto":1000},{"itemId":70011,"hoje":1421,"teto":5000},{"itemId":70000,"hoje":34546,"teto":200000}]}', S, D, t);
  V.interpretar('{"t":"economia","em":1798548196318,"treinadores":211577,"diamantes":{"total":1825174,"treinadores":75100},"gemas":{"total":38024889,"treinadores":52700},"coins":{"total":50517963301018,"treinadores":211446}}', S, D, t);
  const dia = S.diario['2026-12-29'];
  igual(dia.tetoHoras, 9.7, 'horas desde a meia-noite de Brasília, pelo que falta');
  igual(dia.tetos[70011].hoje, 1421, 'Fragmento de Chave caído no dia');
  igual(dia.economia.gemas, 38024889, 'Gemas do jogo inteiro');
  V.guardarVendaGlobal(S, { id: 1, tipo: 'pokemon', moeda: 'orb', bruto: 300, em: t, ficha: { nome: 'Numel', level: 50, shiny: true, nota: 5.1, potencia: 1 } });
  V.guardarVendaGlobal(S, { id: 2, tipo: 'pokemon', moeda: 'orb', bruto: 20, em: t, ficha: { nome: 'Rattata', level: 50, nota: 1, potencia: 1 } });
  V.guardarVendaGlobal(S, { id: 2, tipo: 'pokemon', moeda: 'orb', bruto: 20, em: t, ficha: { nome: 'Rattata', level: 50, nota: 1, potencia: 1 } });
  igual([dia.vendasN, dia.vendasGemas, dia.shinyN, S.vendas.length].join(','), '2,320,1,1', 'o diário conta toda venda de pokemon em Gemas uma vez; a base de preço guarda só a que pode valer anúncio');
  igual(S.arquivo['2026-12-29'].length, 2, '29/12 10h14, pedido dela ("a captura dos dados é para continuar"): toda venda de pokemon em Gemas vai para o arquivo do dia, uma vez');
  igual(V.linhaDeVenda({ id: 9, em: 1798548000000, bruto: 30, vendedor: 'swastaiger', comprador: 'GutoSwastaiger', pokemonId: 77, ficha: { nome: 'Abomasnow', level: 687, nota: 3.581, quality: 1.528, potencia: 4, tmAoe: true, ivs: { hp: 12, atk: 9, def: 3, spAtk: 13, spDef: 29, speed: 31 } } }), '9,29975800,Abomasnow,687,3581,97,1528,4,0,1,3000,1,77,12/9/3/13/29/31', 'a linha sai com as colunas do historico.txt do monitor antigo, com a marca de transferência por nome parecido');
  V.lerMercado(S, { aba: 'itens', resumo: { 70011: { anuncios: 40, minOrb: 145 } }, medias: { 70011: { orb: { media: 143, unidades: 900 } } } }, t);
  igual(dia.frag[70011].media, 143, 'média de 7 dias do fragmento guardada no dia');
  V.interpretar('{"t":"tetosDoDia","faltaMs":3600000,"tetos":[{"itemId":70011,"hoje":5000,"teto":5000}]}', S, D, t + 10 * 3600e3);
  igual(dia.tetos[70011].bateu, 23, 'quando o item bate o teto, fica a hora');
  const txt = V.diarioTxt(S, t).join('\n');
  for (const pedaco of ['2026-12-29: 2 vendas de pokemon em Gemas vistas (320 Gemas), 1 de shiny (média 300)', 'BATEU o teto às 23 h', '211.577 treinadores, 38.024.889 Gemas em 52.700 contas'])
    igual(txt.indexOf(pedaco) >= 0, true, 'o diário traz: ' + pedaco);
  igual(V.relatorioTxt(S, t).indexOf('== Diário') >= 0, true, 'o diário entra no relatório');
});

caso('29/12 12h42, pedido dela ("era para ver todos os shines que estão sendo anunciados"; "comprar um de 500, 600 gemas, se for bom, vale a pena"): a lista de shiny vem sem filtro de nota, página a página, e shiny de nível alto barato vira aviso', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const t = Date.UTC(2026, 11, 29, 15, 0), S = V.estadoNovo();
  const an = (id, preco, level, shiny) => ({ id, tipo: 'pokemon', moeda: 'orb', preco, vendedor: 'Fulano', ficha: { nome: 'Chimchar', level, shiny, quality: 1.113, potencia: 1, nota: 5.516, tipos: ['FIRE'], poder: 9000, ivs: { hp: 1, atk: 2, def: 3, spAtk: 4, spDef: 5, speed: 6 } } });
  S.varrer = true; S.esperaVitrine = [{ k: 'lista', em: t }, { k: 'lista', em: t }];
  const a0 = V.lerMercado(S, { aba: 'vitrine', total: 30, pagina: 0, porPagina: 24, linhas: [an(1, 573, 2237, true), an(5, 900, 100, true)] }, t);
  igual(a0.length, 0, '29/12 12h55, ela ("eu não quero que fique me avisando todos"): o barato de nível alto não vai para o Telegram');
  igual(S.pedirPagLista, 1, 'com mais anúncios do que cabem na página, pede a seguinte');
  V.lerMercado(S, { aba: 'vitrine', total: 30, pagina: 1, porPagina: 24, linhas: [an(6, 5000, 300, true)] }, t);
  igual([S.varrer, S.lista.length, S.lista[0].ficha.poder].join(','), 'false,3,9000', 'na última página a lista inteira fica guardada, com a ficha');
  igual(V.relatorioTxt(S, t).indexOf('Shiny de nível') < 0, true, '29/12 21h21, ela ("eu já não aguento mais errar compra de reforço do PvP"): a lista de shiny de nível alto barato saiu do relatório; no lugar entra a de atiradores por espécie');
  igual(V.pedidoDeLeitura({ t: 'market.listar', tipo: 'pokemon', moeda: 'orb', busca: '', ordem: 'baratos', criterios: [], elementos: [], tiposUnidos: true, categoria: '', soShiny: true, pagina: 3 }), true, 'o pedido de página da lista é leitura');
});

/* 31/12 10h23: a decisão do aviso de shiny passou para shinyCandidato e shinyDecide (com a IA quando há chave); este atalho dá a resposta sem a IA, como as versões 0.9.5 a 0.16.0 */
function abaixoDoPreco(V, S, l, t) { const v = V.shinyCandidato(S, l, t); if (!v) return null; const d = V.shinyDecide(S, { v, l, visto: t }, t); return d.avisar ? { est: d.ref } : null; }

caso('29/12 13h09, pedido dela ("o bot analisava todos os shines e via se havia uma pechincha ... se tiver um pokemon de 2.000 gemas sendo anunciado e que ele na verdade custa 20.000, eu quero saber"): a vigia usa o modelo de shiny do bot antigo e avisa o anúncio a até 40% da estimativa', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const M = JSON.parse(require('fs').readFileSync(path.join(RAIZ, 'modelo-shiny.json'), 'utf8'));
  const f = { nome: 'Tyranitar', level: 2000, nota: 6.5, quality: 1.4, potencia: 3, ivTotal: 130, shiny: true, ivs: { hp: 20, atk: 25, def: 20, spAtk: 20, spDef: 20, speed: 25 } };
  const m = V.preverShiny(M, f);
  igual(m && m.valor > 3000, true, 'o modelo do repositório avalia um Tyranitar shiny bom em milhares de Gemas (deu ' + (m && m.valor) + ')');
  const est = Math.round(m.valor * 0.7), an = (preco) => ({ id: 77, tipo: 'pokemon', moeda: 'orb', preco, vendedor: 'Fulano', ficha: f });
  const t0 = Date.UTC(2026, 11, 29, 16), SM = V.estadoNovo(); SM.modeloShiny = M; SM.shinyDia = { '2026-12-29': { Tyranitar: 5 } };
  igual(!!abaixoDoPreco(V, SM, an(Math.floor(0.4 * est)), t0), true, 'a 40% da estimativa com o desconto de mercado, avisa (31/12: a função recebe o estado da conta e usa valorShiny; espécie que gira)');
  igual(abaixoDoPreco(V, SM, an(Math.floor(0.4 * est) + 20), t0), null, 'acima de 40%, não');
  igual(abaixoDoPreco(V, SM, Object.assign(an(10), { ficha: Object.assign({}, f, { shiny: false }) }), t0), null, 'comum não entra nesta regra');
  igual(abaixoDoPreco(V, V.estadoNovo(), an(10), t0), null, 'sem o modelo carregado não avisa nada');
  const a = abaixoDoPreco(V, SM, an(Math.floor(0.1 * est)), t0);
  const txt = V.textoShinyBarato(an(Math.floor(0.1 * est)), a).split('\n');
  igual(txt.length, 2, '29/12 16h01, ela ("era coisa de 2 linhas, 3 no máximo"): o aviso tem duas linhas');
  igual(/^🔎 COMPRAR: Shiny Tyranitar Nv 2000 \(P3, Q 1,4, nota 6,5\) por [\d.]+ Gemas\. Vale ~[\d.]+ \(lucro ~[\d.]+, [\d.]+%\)\.$/.test(txt[0]), true, 'primeira linha: o que comprar, por quanto, quanto vale e o lucro');
  igual(txt[1], 'Vendedor Fulano, anúncio 77.', 'segunda linha: vendedor e número do anúncio');
  const pg = { aba: 'vitrine', total: 1, pagina: 0, linhas: [an(Math.floor(0.1 * est))] };
  igual(V.lerMercado(SM, pg, t0).length, 0, 'visto pela primeira vez, espera a conferência');
  igual(V.lerMercado(SM, pg, t0 + 11e3).map((x) => x.chave).join(','), 'pechincha77', '31/12 10h23, ela ("coisa de 10 segundos ... se realmente o anúncio continuar, aí o bot avisa"): 11 s depois, ainda anunciado, vira um aviso só');
  igual(SM.shinyLog.length === 1 && SM.shinyLog[0].avisou === true && SM.shinyLog[0].comIa === false, true, 'e a avaliação fica anotada para o relatório');
});

caso('29/12 13h17, correção dela ("antes o bot conseguia entrar em todos os sorteios assim que eram publicados ... retido de 2 minutos ... daria tempo de me mandar uma mensagem no Telegram"): a vigia pede os anúncios novos a cada 20 s com o pedido do monitor antigo, e a resposta dele não mexe na varredura da lista', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const t = Date.UTC(2026, 11, 29, 16, 20), S = V.estadoNovo();
  const feed = V.agendaLeitura('biafontenelle', t, {}, true).filter((x) => x.chave === 'feed')[0];
  igual(JSON.stringify(feed.pedidos[0]), '{"t":"market.listar","tipo":"pokemon","ordem":"menor_preco","moeda":"orb","busca":"","criterios":[],"elemento":""}', 'o pedido é o mesmo do monitor antigo (V3_PEDIDO_FEED em Gemas)');
  igual(V.pedidoDeLeitura(feed.pedidos[0]), true, 'e é leitura');
  igual(V.agendaLeitura('biafontenelle', t, { feed: t - 19e3 }, true).some((x) => x.chave === 'feed'), false, 'antes de 20 s não pede de novo');
  igual(V.agendaLeitura('biafontenelle', t, {}, false).some((x) => x.chave === 'feed'), false, 'com a pechincha desligada no menu não pede');
  igual(V.agendaLeitura('Vortek77', t, {}, true).some((x) => x.chave === 'feed'), false, 'extra não pede');
  S.modeloShiny = JSON.parse(require('fs').readFileSync(path.join(RAIZ, 'modelo-shiny.json'), 'utf8'));
  S.varrer = true; S.listaAcum = { 1: { id: 1 } }; S.esperaVitrine = [{ k: 'feed', em: t }];
  const f = { nome: 'Tyranitar', level: 2000, nota: 6.5, quality: 1.4, potencia: 3, ivTotal: 130, shiny: true, ivs: { hp: 20, atk: 25, def: 20, spAtk: 20, spDef: 20, speed: 25 } };
  const linha = { id: 88, tipo: 'pokemon', moeda: 'orb', preco: 200, estado: 'aberto', vendedor: 'Fulano', criadoEm: t - 30e3, compravelEm: t + 90e3, ficha: f };
  const pagina = (ls) => ({ aba: 'vitrine', total: 9000, pagina: 0, porPagina: 24, ordem: 'menor_preco', linhas: ls });
  const a0 = V.lerMercado(S, pagina([linha]), t);
  igual(a0.length, 0, '29/12 16h18, ela ("faz uma checagem depois de alguns segundos pra ver se ainda tá lá, e aí, se tiver, me manda"): na primeira vez que é visto ainda não avisa');
  igual([S.varrer, Object.keys(S.listaAcum).join(','), S.pedirPagLista || 0, S.feed.maisNovoHa, S.feed.ordem].join('|'), 'true|1|0|30|menor_preco', 'a resposta dos novos não zera nem avança a varredura; fica anotado há quanto tempo foi criado o mais novo e a ordem que o jogo devolveu');
  S.esperaVitrine.push({ k: 'feed', em: t + 20e3 });
  const a = V.lerMercado(S, pagina([linha]), t + 20e3);
  igual(a.map((x) => x.chave).join(','), 'pechincha88', 'na leitura seguinte, ainda na lista, o shiny muito abaixo da estimativa vira aviso (31/12 10h23, ela: a espera é de 10 s, não de 40)');
  igual(/Libera às \d\d:\d\d\./.test(a[0].texto), true, 'o aviso diz a que horas o anúncio libera');
  S.esperaVitrine.push({ k: 'feed', em: t + 40e3 });
  igual(V.lerMercado(S, pagina([linha]), t + 40e3).length, 0, 'e não repete');
  const outro = Object.assign({}, linha, { id: 89, criadoEm: t + 50e3 }), velho = Object.assign({}, linha, { id: 90, preco: 999999, criadoEm: t - 600e3 });
  S.esperaVitrine.push({ k: 'feed', em: t + 60e3 }); V.lerMercado(S, pagina([outro, velho]), t + 60e3);
  S.esperaVitrine.push({ k: 'feed', em: t + 100e3 });
  igual(V.lerMercado(S, pagina([velho]), t + 100e3).length, 0, 'anúncio que saiu da lista antes da conferência (a lista ainda chega a anúncios mais velhos que ele) não vira aviso');
  S.esperaVitrine = [];
  igual(V.lerMercado(S, { aba: 'vitrine', total: 50, pagina: 0, linhas: [] }, t).length, 0, 'lista que veio da tela dela (sem pedido do vigia) também não mexe na varredura');
  igual(S.varrer, true, 'varredura intacta');
});

caso('29/12 15h34, aviso real: Shiny Squirtle Nv 308 a 2 Gemas chegou no Telegram, mas a busca "qualquer shiny até 300" do Radar dela já entrava no sorteio. Pedido dela (15h55): "deixar essas mensagens só pro que não tá dentro da regra automática"', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const S = V.estadoNovo();
  S.retrato = { automation: { radar: { on: true, som: false, buscas: [
    { id: 2, on: true, tipo: 'pokemon', moeda: 'orb', precoOrb: 300, soShiny: true, comprar: 1 },
    { id: 3, on: true, tipo: 'pokemon', moeda: 'orb', precoOrb: 2000, busca: '+larvitar', soShiny: true, notaMin: 6, comprar: 1 },
    { id: 1, on: true, tipo: 'pokemon', moeda: 'orb', precoOrb: 2000, busca: '+gible', soShiny: true, notaMin: 6, comprar: 1 }] } } };
  const an = (nome, nota, preco, shiny) => ({ id: 4749008, tipo: 'pokemon', moeda: 'orb', preco, vendedor: 'LuizZonetti1', ficha: { nome, level: 308, shiny, nota, quality: 1.099, potencia: 1, ivs: { hp: 20, atk: 20, def: 27, spAtk: 2, spDef: 29, speed: 30 } } });
  igual(V.radarCobre(S, an('Squirtle', 5.36, 2, true)), true, 'o Squirtle shiny a 2 Gemas cai na busca de até 300: sem aviso');
  igual(V.radarCobre(S, an('Squirtle', 5.36, 900, true)), false, 'o mesmo a 900 não cai em busca nenhuma: avisa');
  igual(V.radarCobre(S, an('Tyranitar', 6.2, 1800, true)), true, 'família de Larvitar, nota 6+, até 2.000: o Radar pega');
  igual(V.radarCobre(S, an('Tyranitar', 5.9, 1800, true)), false, 'nota abaixo de 6 fica fora da busca');
  igual(V.radarCobre(S, an('Garchomp', 6.1, 2000, true)), true, 'família de Gible, que entrou em 29/12');
  igual(V.radarCobre(S, an('Squirtle', 5.36, 2, false)), false, 'comum não é coberto pelas buscas de shiny');
  S.retrato.automation.radar.buscas[0].compradas = 1;
  igual(V.radarCobre(S, an('Squirtle', 5.36, 2, true)), false, 'busca que já comprou o que tinha de comprar não cobre mais');
  S.retrato.automation.radar.buscas[0].compradas = 0; S.retrato.automation.radar.on = false;
  igual(V.radarCobre(S, an('Squirtle', 5.36, 2, true)), false, 'com o Radar desligado no alto, nada é coberto');
  S.retrato.automation.radar.on = true; S.modeloShiny = JSON.parse(require('fs').readFileSync(path.join(RAIZ, 'modelo-shiny.json'), 'utf8'));
  igual(V.lerMercado(S, { aba: 'vitrine', total: 9, pagina: 0, linhas: [Object.assign(an('Squirtle', 5.36, 2, true), { estado: 'aberto' })] }, Date.UTC(2026, 11, 29, 18, 34)).length, 0, 'lido no Mercado, o caso de 15h34 não gera mensagem');
  igual(V.textoOportunidade(Object.assign(an('Squirtle', 5.36, 900, true), { id: 5 }), 3000), '🔎 COMPRAR: Shiny Squirtle Nv 308 (P1, Q 1,099, nota 5,36) por 900 Gemas. Vale ~3.000 (lucro ~1.785, 198%).\nVendedor LuizZonetti1, anúncio 5.', 'o texto inteiro, em duas linhas; a taxa de 3.000 é 65 + 250 = 315');
});

caso('29/12 16h08, pedido dela ("o ajuste de giro também, porque eu não quero comprar espécie que praticamente não vende e eu vou ficar com essas gemas empacadas"): a estimativa do shiny é reduzida pelo giro da espécie, com os números do monitor antigo', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const t = Date.UTC(2026, 11, 29, 19, 0), S = V.estadoNovo();
  const venda = (id, nome, bruto, de, para) => ({ id, tipo: 'pokemon', moeda: 'orb', bruto, em: t - 3600e3, vendedor: de || 'a', comprador: para || 'b', ficha: { nome, shiny: true, level: 50, nota: 5.5, quality: 1.1, potencia: 1 } });
  for (let i = 0; i < 5; i++) V.guardarVendaGlobal(S, venda(100 + i, 'Larvitar', 2000));
  V.guardarVendaGlobal(S, venda(200, 'Larvitar', 50)); V.guardarVendaGlobal(S, venda(201, 'Larvitar', 2000, 'swastaiger', 'GutoSwastaiger'));
  V.guardarVendaGlobal(S, venda(300, 'Delibird', 900));
  igual(S.shinyDia['2026-12-29'].Larvitar, 5, 'conta só venda de 100 Gemas ou mais e sem transferência');
  igual(V.shinyGiro(S, 'Larvitar', t).classe, 'gira', 'cinco vendas num dia: gira, mesmo sem a lista de anúncios');
  igual(V.shinyGiro(S, 'Larvitar', t).coef, 0.7, 'espécie que gira: só o desconto de mercado');
  igual(V.shinyGiro(S, 'Delibird', t).classe, 'média', 'uma venda e sem a lista inteira: média');
  igual(V.shinyGiro(S, 'Delibird', t).coef, 0.49, 'média: 0,7 vezes 0,7');
  S.listaCheiaEm = t; S.listaTotal = 60; S.lista = []; for (let i = 0; i < 60; i++) S.lista.push({ id: i, ficha: { nome: 'Delibird' } });
  const g = V.shinyGiro(S, 'Delibird', t);
  igual([g.classe, g.coef].join(' '), 'lenta 0.42', '60 anunciados para 1 venda por dia dá 60 dias de estoque: lenta, 0,6 vezes 0,7');
  const M = JSON.parse(require('fs').readFileSync(path.join(RAIZ, 'modelo-shiny.json'), 'utf8'));
  const f = { nome: 'Tyranitar', level: 2000, nota: 6.5, quality: 1.4, potencia: 3, ivTotal: 130, shiny: true }, m = V.preverShiny(M, f).valor;
  const an = (preco) => ({ id: 1, tipo: 'pokemon', moeda: 'orb', preco, ficha: f });
  S.modeloShiny = M; S.shinyDia['2026-12-29'].Tyranitar = 5;
  igual(!!abaixoDoPreco(V, S, an(Math.floor(0.4 * 0.7 * m) - 5), t), true, 'espécie que gira: vale o desconto de mercado sozinho');
  S.shinyDia['2026-12-29'].Tyranitar = 0; for (let i = 0; i < 60; i++) S.lista.push({ id: 100 + i, ficha: { nome: 'Tyranitar' } });
  igual(abaixoDoPreco(V, S, an(Math.floor(0.4 * 0.7 * m) - 5), t), null, 'o mesmo preço numa espécie lenta já não é aviso');
  igual(V.shinyGiro(V.estadoNovo(), 'Unown', t).classe, 'média', 'sem a lista de anúncios, espécie sem venda é média');
  const SZ = V.estadoNovo(); SZ.shinyDia = { '2026-12-27': { Larvitar: 1 } }; SZ.listaCheiaEm = t; SZ.listaTotal = 1; SZ.lista = [{ id: 1, ficha: { nome: 'Larvitar' } }];
  igual(V.shinyGiro(SZ, 'Unown', t).classe, 'lenta', '31/12, auditoria: com 3 dias de base, espécie sem venda e sem anúncio dá 60 dias de estoque (lenta), como no monitor de 30 dias; antes saía "gira"');
});

caso('29/12 16h15, aviso real: Venusaur Nv 148 P2 a 5 Gemas saiu como pechincha com "8 vendas parecidas, mediana 419", comparado com vendas de P4 e P5. A potência entra na comparação', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const t = Date.UTC(2026, 11, 29, 19, 15), vendas = [];
  for (let i = 0; i < 8; i++) vendas.push({ id: i, em: t - 3600e3, nome: 'Venusaur', level: 150, nota: 3.6, pot: 5, q: 1.2, sh: 0, bruto: 115 + 80 * i, de: 'a', para: 'b' });
  const f = { nome: 'Venusaur', level: 148, nota: 3.57, potencia: 2, quality: 1.8, shiny: false };
  igual(V.parecidas(vendas, f, t).length, 0, 'venda de P5 não é parecida com um P2');
  const S = V.estadoNovo(); S.vendas = vendas; S.modeloShiny = JSON.parse(require('fs').readFileSync(path.join(RAIZ, 'modelo-shiny.json'), 'utf8'));
  igual(V.lerMercado(S, { aba: 'vitrine', total: 1, pagina: 0, linhas: [{ id: 1, tipo: 'pokemon', moeda: 'orb', estado: 'aberto', preco: 5, vendedor: 'WipaBoss2', ficha: f }] }, t).length, 0, '29/12 16h24, ela ("os avisos pra eu comprar é só de Shiny ... a revenda de pokemon comum não existe mais"): comum nunca vira aviso de compra');
  igual(V.parecidas(vendas, Object.assign({}, f, { potencia: 5 }), t).length, 8, 'um P5 da mesma faixa continua sendo comparado com elas');
});

caso('29/12 21h21, pedido dela de pôr no relatório a leitura do reforço com o número do anúncio. EDITADO em 30/12/2026 21h25, decisão dela ("deixa assim algum tipo de alerta aí, tipo, e testar, pode pôr no relatório isso, essa vigia de lista do Shinies"): a lista de atiradores comuns foi apagada (no simulador mudavam de 0 a 2 pontos) e a lista passa a ser de shiny até 1.500 Gemas, com força na arena de 1.900 ou mais, sempre marcada "sem teste" (31/12: o preço sobre o modelo vai escrito e não corta, porque o retreino da noite mudou o Floatzel de 2.576 para 1.792)', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const t = Date.UTC(2026, 11, 31, 0, 30), S = V.estadoNovo();
  S.modeloShiny = JSON.parse(require('fs').readFileSync(path.join(RAIZ, 'modelo-shiny.json'), 'utf8'));
  const flo = { nome: 'Floatzel', level: 3216, quality: 1.181, potencia: 1, nota: 5.978, shiny: true, ivTotal: 117, ivs: { hp: 16, atk: 16, def: 25, spAtk: 10, spDef: 32, speed: 18 } };
  const lin = (id, preco, f, extra) => Object.assign({ id, tipo: 'pokemon', moeda: 'orb', estado: 'aberto', preco, vendedor: 'Fulano', expiraEm: t + 86400e3, ficha: f }, extra || {});
  const c = V.candidatoReforco(S, lin(4817413, 1500, flo), t);
  igual(!!c && c.forca >= 2000 && c.forca <= 2100 && c.v.valor > 0, true, 'o Floatzel shiny Nv 3216 a 1.500 (30/12, 44% no simulador contra o corte) é candidato: força perto de 2.060, com o preço sobre o modelo escrito');
  igual(V.candidatoReforco(S, lin(1, 1501, flo), t), null, 'acima de 1.500 Gemas não entra');
  igual(V.candidatoReforco(S, lin(3, 300, Object.assign({}, flo, { level: 900 })), t), null, 'shiny de nível baixo (força abaixo de 1.900) não entra');
  igual(V.candidatoReforco(S, lin(4, 300, Object.assign({}, flo, { shiny: false })), t), null, 'comum não entra');
  igual(V.candidatoReforco(S, lin(5, 300, flo, { moeda: 'gold' }), t), null, 'anúncio em Coins não entra');
  igual(V.agendaLeitura('biafontenelle', t, {}, true).some((x) => x.chave === 'reforco'), false, 'não há mais pedido de leitura por espécie: a lista sai dos shiny que o vigia já lê');
  igual(V.pedidoDeLeitura({ t: 'market.listar', busca: 'alakazam', nivelMin: '1400' }), false, 'e os filtros que só aquele pedido usava saíram da lista de campos permitidos');
  const pagina = (linhas) => { S.varrer = true; S.esperaVitrine = [{ k: 'lista', em: t }]; return V.lerMercado(S, { aba: 'vitrine', total: linhas.length, pagina: 0, porPagina: 24, linhas }, t); };
  const a1 = pagina([lin(4817413, 1500, flo)]);
  igual(a1.filter((x) => /Candidato a reforço/.test(x.texto)).length, 0, 'o candidato que já estava anunciado na primeira lista inteira não vira Telegram');
  const rel = V.relatorioTxt(S, t);
  igual(/== Reforço de PvP: shiny até 1\.500 Gemas com força na arena de 1\.900 ou mais\. SEM teste no simulador[^\n]*\nShiny Floatzel Nv 3216 [^\n]* a 1\.500 Gemas, força na arena 2\.0\d\d\. Vale ~[\d.]+ Gemas\. Vendedor Fulano, anúncio 4817413\. IVs 16\/16\/25\/10\/32\/18 \(HP\/ATK\/DEF\/SP\.ATK\/SP\.DEF\/SPD\)\./.test(rel), true, 'entra no relatório com preço, força, valor de shiny, vendedor, número do anúncio e IVs (editado em 31/12 10h07, print dela do Scolipede: sai o modelo cru, entra o valor de shiny)');
  /* editado em 01/01/2027 20h32, decisão dela: "parar de receber esses avisos de reforço do PvP". O candidato novo também não vira Telegram;
     fica só no relatório, e o teste no simulador é rotina do chat. */
  const a2 = pagina([lin(4817413, 1500, flo), lin(4900001, 1400, flo)]);
  igual(a2.filter((x) => /reforço/i.test(x.texto)).length, 0, 'candidato novo, depois da primeira lista, não vira Telegram');
  igual(/anúncio 4900001/.test(V.relatorioTxt(S, t)), true, 'mas entra na lista do relatório');
});

caso('30/12 21h25, reclamação dela ("recebi uma mensagem no Telegram toda esquisita ... o número do item"): a Torre deu um Fragmento de Z-Move (item 59194) e o aviso saiu "ganhou item 59194"; os dois itens de disco têm nome fixo', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const t = Date.UTC(2026, 11, 31, 0, 30), S = V.estadoNovo(); S.nick = 'biafontenelle';
  S.itens = { 59194: 0, 40530: 0 }; S.itensMercado = { em: t, resumo: { 59194: { minOrb: 350 }, 40530: { minOrb: 418 } }, medias: { 59194: { orb: { media: 329 } }, 40530: { orb: { media: 420 } } } };
  const m = V.mudancasDoEstado(S, { items: { 59194: 1, 40530: 1 } }, false).map((x) => x.texto).join('\n');
  igual(/entrou Fragmento de Z-Move \(TM Disk Piece\) na mochila/.test(m), true, 'o 59194 sai com o nome');
  igual(/entrou Peça de disco AoE \(AoE TM Disk Piece\) na mochila/.test(m), true, 'o 40530 também');
  igual(/(ganhou|entrou) item \d+/.test(m), false, 'e nenhum dos dois sai como número');
});

caso('31/12 07h41, print dela ("não entendi essas mensagens"): a mesma venda de Boss Token chegou duas vezes (uma do aviso do jogo, outra da tela de histórico) e o aviso de teto do Radar veio igual de cada conta; uma mensagem por venda, e o teto só pela principal', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const t = Date.UTC(2026, 11, 31, 9, 35), S = V.estadoNovo(), D = V.diagNovo(); S.nick = 'CoxinhaFria';
  const hist = (linhas, quando) => V.interpretar(JSON.stringify({ t: 'market', aba: 'historico', linhas }), S, D, quando);
  hist([{ id: 10, descricao: '5× Boss Token', bruto: 50, moeda: 'orb', comprador: 'x' }], t);
  const a1 = V.interpretar(JSON.stringify({ t: 'batalha', ev: [{ k: 'marketVendido', descricao: '19× Boss Token', bruto: 190, moeda: 'orb' }] }), S, D, t + 1000).filter((x) => /vendeu/.test(x.texto));
  igual(a1.map((x) => x.texto).join('|'), '💰 CoxinhaFria vendeu 19× Boss Token por 190 Gemas.', 'o aviso do jogo sai na hora');
  const linha = { id: 11, descricao: '19× Boss Token', bruto: 190, moeda: 'orb', comprador: 'realduffy' };
  igual(hist([linha], t + 60e3).filter((x) => /vendeu/.test(x.texto)).length, 0, 'a mesma venda lida um minuto depois no histórico não vira segunda mensagem');
  igual(hist([linha, { id: 12, descricao: '13× Boss Token', bruto: 130, moeda: 'orb', comprador: 'realduffy' }], t + 120e3).map((x) => x.texto).join('|'), '💰 CoxinhaFria vendeu 13× Boss Token por 130 Gemas para realduffy.', 'a venda que o jogo não avisou (aba fechada na hora) continua saindo pelo histórico');
  const src = require('fs').readFileSync(path.join(RAIZ, 'pokeidle-vigia.user.js'), 'utf8');
  igual(/if \(nick === PRINCIPAL\) for \(const t of tetosRadar\(S, agoraT\)\)/.test(src), true, 'o aviso de teto do Radar só sai pela principal');
});

caso('31/12 08h33, reclamação dela ("teve uma compra de shiny e não avisou isso no Telegram"): o Radar da Vortek77 ganhou o sorteio do Charizard shiny Nv 1925 a 2.000 em 30/12 23h16 e o aviso dizia só "comprou no RMT: Charizard Nv 1925"; a compra de um achado do Radar sai com a ficha, os IVs e o sorteio', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const t = Date.UTC(2026, 11, 31, 2, 16), S = V.estadoNovo(), D = V.diagNovo(); S.nick = 'Vortek77';
  V.anotarAchado(S, { id: 4872762, tipo: 'pokemon', preco: 2000, moeda: 'orb', compra: true, ficha: { nome: 'Charizard', level: 1925, potencia: 2, quality: 1.075, nota: 6.104, shiny: true, ivs: { hp: 26, atk: 24, def: 27, spAtk: 4, spDef: 26, speed: 32 } } }, t);
  V.anotarSorteio(S, { k: 'mktSorteio', fase: 'fim', id: 4872762, total: 4, ok: true }, t);
  const ev = { k: 'marketComprado', descricao: 'Charizard Nv 1925', total: 2000, moeda: 'orb', sobra: 0, trancado: true, id: 4872762, sorteio: true, radar: { busca: 3, falta: 0 } };
  const a = V.interpretar(JSON.stringify({ t: 'batalha', ev: [ev] }), S, D, t).map((x) => x.texto);
  igual(a.join('|'), '🏆 Vortek77 comprou pelo Radar: Shiny Charizard Nv 1925 (P2, Q 1,075, nota 6,1) por 2.000 Gemas (sorteio com 4).\nSem estimativa: o modelo de shiny ainda não carregou. Essa busca do Radar se desligou.', 'editado em 31/12 09h46 (pedido dela de pente fino nas mensagens): duas linhas; sem o modelo carregado a mensagem diz isso');
  igual(V.interpretar(JSON.stringify({ t: 'batalha', ev: [{ k: 'marketComprado', descricao: '3× Boss Token', total: 30, moeda: 'orb', id: 99 }] }), S, D, t).length, 0, 'compra que ela faz à mão (sem a marca do Radar) não gera mensagem');
});

caso('29/12 22h13, pedido dela ("sempre tem uma faixa de anúncios que tá retido, que é a mais barata ... e tem um resto que tá normal. Eu tô usando esse preço": Bicycle vendido a 114 com o conselho em 90): o preço sugerido do item sai dos anúncios já liberados, não do menor anúncio', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const t = Date.UTC(2026, 11, 30, 1, 0), S = V.estadoNovo();
  S.itensMercado = { em: t, resumo: { 70013: { minOrb: 91, anuncios: 275 } }, medias: { 70013: { orb: { media: 94, unidades: 100 } } } };
  igual(V.conselhoItem(S, 70013, 2).texto, '2 Fragmento de Bicicleta: média de 7 dias 94 Gemas. Anunciar a 94. Não li os anúncios deste item; o menor anúncio aberto (91) não serve de preço. Olhe o bloco de anúncios liberados na primeira página.', 'sem a leitura dos anúncios do item, o conselho é a média de 7 dias e nunca o menor anúncio (22h34, ela: é pelo menor anúncio que manipulam o mercado)');
  const l = (preco, seg) => ({ id: preco * 10 + seg, tipo: 'item', itemId: 70013, moeda: 'orb', estado: 'aberto', preco, qtd: 1, criadoEm: t - 600e3, compravelEm: t + seg * 1000 });
  V.anotarFaixa(S, { aba: 'item', itemId: 70013, moeda: 'orb', linhas: [l(91, 60), l(92, 30), l(93, 90), l(99, -500), l(112, -500), l(115, -500), l(115, -400), l(118, -300)] }, t);
  igual([S.faixas[70013].retidos, S.faixas[70013].retidoMin, S.faixas[70013].livres, S.faixas[70013].livreMin, S.faixas[70013].bloco, S.faixas[70013].blocoN, S.faixas[70013].soltos].join(','), '3,91,5,99,112,3,1', 'três na retenção desde 91; um solto a 99; o bloco começa em 112, com 3 anúncios juntos');
  igual(V.conselhoItem(S, 70013, 2).texto, '2 Fragmento de Bicicleta: bloco de anúncios liberados em 112 Gemas (3 juntos); 1 solto abaixo, desde 99; 3 na retenção, desde 91; média de 7 dias 94. Anunciar a 112.', 'um número só: o preço do bloco, sem "1 abaixo do menor"');
  const bt = (preco, seg) => ({ id: preco * 100 + seg, tipo: 'item', itemId: 70000, moeda: 'orb', estado: 'aberto', preco, qtd: 1, compravelEm: t + seg * 1000 });
  V.anotarFaixa(S, { aba: 'item', itemId: 70000, moeda: 'orb', linhas: [bt(7, 20), bt(7, 40), bt(7, 60), bt(7, 80), bt(7, -5), bt(10, -900), bt(10, -800), bt(10, -700), bt(10, -600), bt(11, -500)] }, t);
  igual([S.faixas[70000].bloco, S.faixas[70000].soltos, S.faixas[70000].retidos].join(','), '10,1,4', 'o caso que ela contou: Boss Token com os de 7 na retenção e o bloco em 10');
  igual(V.pedidoDeLeitura({ t: 'market.item', itemId: 70013, moeda: 'orb' }), true, 'o pedido dos anúncios de um item é leitura (é o que a tela do item manda)');
  igual(V.pedidoDeLeitura({ t: 'market.comprarLote', tipo: 'item', itemId: 70013, moeda: 'orb', qtd: 1 }), false, 'compra de item não passa');
  igual(V.agendaLeitura('biafontenelle', t, {}, false, ['70011', '70013']).filter((x) => x.chave === 'faixas')[0].pedidos.map((p) => p.t + p.itemId).join(','), 'market.item70011,market.item70013', 'a principal pede os anúncios de cada fragmento do resumo');
  igual(V.agendaLeitura('Vortek77', t, {}, false, ['70011']).some((x) => x.chave === 'faixas'), false, 'a extra não pede');
  igual(V.interpretar(JSON.stringify({ t: 'market', aba: 'item', itemId: 70011, moeda: 'orb', linhas: [l(140, -10), l(143, -10)] }), S, V.diagNovo(), t).length, 0, 'a resposta do jogo é guardada sem aviso');
  igual(S.faixas[70011].livreMin, 140, 'e fica na conta');
});

caso('29/12 22h13, pedido dela (print do painel das lives com "dados de 12:31": "claramente não está sendo atualizado ... tem como voltar a funcionar"): a principal grava o quadro das contas no formato que o painel das lives lê', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const t = Date.UTC(2026, 11, 30, 1, 0), S = V.estadoNovo();
  S.nick = 'biafontenelle'; S.orbs = 11147; S.meus = { em: t, linhas: [{ id: 1, tipo: 'pokemon', preco: 109, moeda: 'orb' }] };
  S.pvpMensal = { lidoEm: t, mes: '2027-01', eu: { pontos: 3118, vitorias: 854, derrotas: 837 }, corte: { pos: 2000, pontos: 3237, em: t } };
  const o = JSON.parse(V.painelTxt(S, [{ nick: 'CapivaraZen', quando: '2026-12-30T00:50:00.000Z', estado: { orbs: 10314 } }, { nick: 'Vortek77', quando: '2026-12-30T00:51:00.000Z', meus: { n: 2, valor: 371 }, estado: { orbs: 5852 } }], t));
  igual(o.contas.map((c) => [c.nick, c.gemas, c.anuncios, c.valor].join(':')).join('|'), 'biafontenelle:11147:1:109|CapivaraZen:10314::|Vortek77:5852:2:371', 'as contas vêm com Gemas; a extra que ainda não grava os anúncios fica sem número em vez de zero inventado');
  igual([o.total.gemas, o.total.anuncios, o.total.valor, o.em].join(','), '27313,3,480,' + t, 'total e hora dos dados');
  igual([o.metas.length, o.metas[0].nome, o.metas[0].direita, o.metas[0].feito].join('|'), '1|PvP do mês: top 2.000|folga -119|false', 'o roteiro traz só o PvP do mês contra o 2.000º; as metas antigas do Coach não voltam');
});


caso('31/12 09h46, pedido dela depois de o Radar comprar o Charizard shiny de SP.ATK 4 a 2.000 ("veja quanto que o bot estima para ele e se o bot está estimando de forma correta"; "a compra não foi notificada, chegou 2 mensagens estranhas"): valor de shiny numa função só, com o IV do ataque que a espécie usa; uma mensagem por compra; mesmo preço nas 4 contas', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const M = JSON.parse(require('fs').readFileSync(path.join(RAIZ, 'modelo-shiny.json'), 'utf8'));
  const t = Date.UTC(2026, 11, 31, 2, 16), H = 3600e3, S = V.estadoNovo(), D = V.diagNovo(); S.nick = 'Vortek77'; S.modeloShiny = M;
  const ivs = { hp: 26, atk: 24, def: 27, spAtk: 4, spDef: 26, speed: 32 };
  const naConta = { id: 428740838, nome: 'Charizard', level: 1925, quality: 1.075, potencia: 2, shiny: true, nota: 6.104, ivs, refinoTotal: 0, stats: { hp: 8444, atk: 8481, def: 8481, spAtk: 7517, spDef: 8802, speed: 10652 } };
  igual(V.papelDaFicha(S, naConta), 0, 'a ficha real da Vortek77 dá Charizard como especial (Ataque base 84, Ataque Especial base 109)');
  igual(V.papelDaFicha(S, { nome: 'Tyranitar', level: 2000, quality: 1.4, potencia: 3, shiny: true, ivs: { atk: 10, spAtk: 30 }, stats: { atk: Math.round((134 + 20) * 20 * Math.pow(1.4, 0.8) * 1.1 * 3), spAtk: Math.round((95 + 60) * 20 * Math.pow(1.4, 0.8) * 1.1 * 3) } }), 1, 'Tyranitar com IV de Ataque baixo e de Ataque Especial alto continua físico: a conta tira o IV');
  igual(JSON.stringify(V.fatorIvShiny(S, naConta)), '{"iv":4,"fis":false,"k":0.72}', 'SP.ATK 4 num atacante especial: fator 0,72');
  const comIv = (n) => ({ nome: 'Charizard', ivs: Object.assign({}, ivs, { spAtk: n }) });
  igual([5, 8, 9, 20, 21, 32].map((n) => V.fatorIvShiny(S, comIv(n)).k).join(' '), '0.8 0.8 0.88 0.88 1 1', 'IV 5 a 8: 0,80; 9 a 20: 0,88; acima de 20 não sobe a estimativa (só o desconto entrou; subir espera o ok dela)');
  igual(V.fatorIvShiny(V.estadoNovo(), { nome: 'Unown', ivs }), null, 'espécie de papel ainda não lido: sem fator');
  const modelo = V.preverShiny(M, naConta).valor;
  igual(V.preverShiny(M, Object.assign({ ivTotal: 139 }, naConta)).valor, modelo, 'a ficha da conta não traz o IV somado: o modelo soma os seis, e dá o mesmo número');
  V.usarApoio(S, { em: t - H, faixas: { 70013: { em: t - H, livres: 5, livreMin: 99, bloco: 112, blocoN: 3, soltos: 1, retidos: 0, retidoMin: 0 } }, giro: { Charizard: 'gira' }, papel: { Tyranitar: 1 } });
  const v = V.valorShiny(S, naConta, t);
  igual(v.valor, Math.round(modelo * 0.7 * 0.72), 'valor = modelo × 0,7 do mercado (espécie que gira) × 0,72 do IV');
  igual(v.valor < 0.55 * modelo, true, 'o Charizard comprado a 2.000 vale perto da metade do que o modelo sozinho dizia (modelo ' + modelo + ', valor ' + v.valor + ')');
  igual(abaixoDoPreco(V, S, { id: 4872762, tipo: 'pokemon', moeda: 'orb', preco: 2000, ficha: naConta }, t), null, 'a 2.000 ele NÃO seria aviso de pechincha: custa bem mais de 40% do valor');
  V.anotarAchado(S, { id: 4872762, tipo: 'pokemon', preco: 2000, moeda: 'orb', compra: true, ficha: { nome: 'Charizard', level: 1925, potencia: 2, quality: 1.075, nota: 6.104, shiny: true, ivs } }, t);
  V.anotarSorteio(S, { k: 'mktSorteio', fase: 'fim', id: 4872762, total: 4, quem: ['biafontenelle', 'CapivaraZen', 'CoxinhaFria', 'Vortek77'], ok: true }, t);
  const ev = { k: 'marketComprado', descricao: 'Charizard Nv 1925', total: 2000, moeda: 'orb', sobra: 0, trancado: true, id: 4872762, sorteio: true, radar: { busca: 3, falta: 0 } };
  const msgs = V.interpretar(JSON.stringify({ t: 'batalha', ev: [ev] }), S, D, t).concat(V.interpretar(JSON.stringify({ t: 'estado', estado: { automation: { radar: { on: true, buscas: [{ id: 3, on: false, tipo: 'pokemon', moeda: 'orb', precoOrb: 2000, busca: '+charmander', soShiny: true, notaMin: 6, compradas: 1 }] } } } }), S, D, t));
  igual(msgs.length, 1, 'o evento da compra e a mudança do contador da busca dão UMA mensagem');
  igual(msgs[0].texto, '🏆 Vortek77 comprou pelo Radar: Shiny Charizard Nv 1925 (P2, Q 1,075, nota 6,1) por 2.000 Gemas (sorteio com 4, só as suas contas).\nVale ~' + v.valor.toLocaleString('pt-BR') + ' Gemas (IV 4 no Ataque Especial puxa para baixo). Essa busca do Radar se desligou.', 'duas linhas: o que comprou, por quanto e o sorteio; quanto vale e o que aconteceu com a busca');
  S.retrato = { pokemons: [naConta] };
  igual(new RegExp('Shiny Charizard Nv 1925 \\(P2, Q 1,075, nota 6,1\\) #428740838 \\(vale ~' + v.valor.toLocaleString('pt-BR').replace('.', '\\.') + ' Gemas pelo modelo de shiny \\(modelo [\\d.]+, espécie gira, IV 4 no Ataque Especial ×0,72\\)\\)').test(V.relatorioTxt(S, t)), true, 'o relatório da extra dá o mesmo valor da mensagem, e não mais a mediana das vendas parecidas (que não vê o IV)');
  S.itensMercado = { em: t, resumo: { 70013: { minOrb: 91 } }, medias: { 70013: { orb: { media: 94 } } } }; S.itens = { 70013: 1 };
  igual(V.mudancasDoEstado(S, { items: { 70013: 2 } }, false)[0].texto, '📦 Vortek77: entrou Fragmento de Bicicleta na mochila (tem 2).\nAnunciar a 112 Gemas (bloco de 3 anúncios liberados).', 'a extra dá o preço do bloco lido pela principal: um preço só nas 4 contas');
  const P = V.estadoNovo(); P.nick = 'biafontenelle'; P.papel = { Charizard: 0 }; P.shinyDia = { '2026-12-30': { Charizard: 19 } }; P.faixas = { 70013: { bloco: 112 } };
  const ap = JSON.parse(V.apoioTxt(P, t));
  igual([ap.giro.Charizard, ap.papel.Charizard, ap.faixas[70013].bloco].join(' '), 'gira 0 112', 'a principal publica o giro, o papel e os blocos de preço');
  const SB = V.estadoNovo(), DB = V.diagNovo(); SB.nick = 'CapivaraZen';
  igual(V.interpretar(JSON.stringify({ t: 'batalha', ev: [{ k: 'bola', shiny: true, sucesso: true }, { k: 'capturado', paraDepot: false, pokemon: { nome: 'Mudkip', level: 20, shiny: true, quality: 1.2, potencia: 1, ivs } }] }), SB, DB, t).length, 1, 'shiny capturado: uma mensagem, a da ficha');
  igual(V.problemas(SB, t + 60e3).filter((x) => /SHINY/.test(x.texto)).length, 0, 'e o relógio não repete');
  V.interpretar(JSON.stringify({ t: 'batalha', ev: [{ k: 'bola', shiny: true, sucesso: true }] }), SB, DB, t);
  igual(V.problemas(SB, t + 60e3).filter((x) => /SHINY CAPTURADO na CapivaraZen/.test(x.texto)).length, 1, 'se a ficha não chega em 30 s, o aviso sai assim mesmo');
});


caso('31/12 10h23, pedidos dela ("tem que arrumar esse negócio da IA"; "40 segundos é muito ... coisa de 10 segundos"; "deixa o aviso só de verificação de humano"): o aviso de shiny volta a passar pela IA como no bot antigo, a conferência é de 10 s e a janela de humano avisa', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const M = JSON.parse(require('fs').readFileSync(path.join(RAIZ, 'modelo-shiny.json'), 'utf8'));
  const t = Date.UTC(2026, 11, 31, 13, 23), S = V.estadoNovo(); S.modeloShiny = M; S.shinyDia = { '2026-12-31': { Tyranitar: 5 } }; S.papel = { Tyranitar: 1 };
  const f = { nome: 'Tyranitar', level: 2000, nota: 6.5, quality: 1.4, potencia: 3, ivTotal: 130, shiny: true, ivs: { hp: 20, atk: 25, def: 20, spAtk: 20, spDef: 20, speed: 25 } };
  const modelo = V.preverShiny(M, f).valor, valor = Math.round(modelo * 0.7), an = (preco, id) => ({ id: id || 1, tipo: 'pokemon', moeda: 'orb', estado: 'aberto', preco, vendedor: 'Fulano', ficha: f });
  igual(V.shinyCandidato(S, an(Math.floor(0.4 * valor)), t).valor, valor, 'o anúncio a até 40% do valor de shiny vai para a IA');
  igual(V.shinyCandidato(S, an(Math.floor(0.4 * valor) + 20), t), null, 'acima disso nem consulta: a IA nunca transformaria em aviso');
  const p = (preco, ia, extra) => Object.assign({ visto: t, comIa: true, ia, l: an(preco), v: V.valorShiny(S, f, t) }, extra || {}), preco = Math.floor(0.3 * valor);
  igual(V.shinyDecide(S, p(preco, undefined), t + 12e3), null, 'com a IA consultada e sem resposta, espera');
  igual(V.shinyDecide(S, p(preco, undefined), t + 26e3).avisar, true, 'passados 25 s sem resposta, decide só pelo valor de shiny');
  const boa = { venda: modelo, pessimista: 0.7 * modelo, confianca: 'média', motivo: 'ok' };
  const d = V.shinyDecide(S, p(preco, boa), t + 12e3);
  igual([d.avisar, d.comIa, d.ref, d.ia].join(' '), 'true true ' + valor + ' ' + Math.round(modelo * 0.7), 'IA de acordo com o modelo: avisa, e a estimativa é o menor dos dois, já com o giro');
  igual(V.shinyDecide(S, p(preco, Object.assign({}, boa, { venda: 0.5 * modelo, pessimista: 0.4 * modelo })), t + 12e3).motivo, 'acima de 40% da estimativa', 'IA mais baixa que o modelo puxa a estimativa: o mesmo preço deixa de ser aviso');
  igual(V.shinyDecide(S, p(preco, Object.assign({}, boa, { confianca: 'baixa' })), t + 12e3).motivo, 'confiança baixa da IA', 'confiança baixa não avisa');
  igual(V.shinyDecide(S, p(preco, Object.assign({}, boa, { pessimista: 0.1 * modelo })), t + 12e3).motivo, 'o pessimista não paga o preço', 'pessimista abaixo do preço não avisa');
  igual(V.shinyDecide(S, p(Math.floor(0.2 * valor), Object.assign({}, boa, { venda: 3 * modelo, pessimista: modelo })), t + 12e3).motivo, 'IA e modelo discordam', 'IA 3 vezes acima do modelo: discordam, não avisa');
  igual(V.shinyDecide(S, p(Math.floor(0.05 * valor), Object.assign({}, boa, { venda: 3 * modelo, pessimista: modelo })), t + 12e3).avisar, true, 'a até 10% da menor estimativa (erro de anúncio) a discordância não barra (decisão dela de 1/12)');
  S.lista = [{ id: 50, preco: Math.floor(0.5 * valor), ficha: { nome: 'Tyranitar', nota: 6.4 } }];
  igual(V.shinyDecide(S, p(preco, boa), t + 12e3).motivo, '1 parecido(s) mais barato(s) anunciado(s)', 'com parecido anunciado por menos de 70% da estimativa não avisa, como no monitor');
  S.lista = [];
  S.vendas = [{ id: 9, em: t - 24 * 3600e3, nome: 'Tyranitar', level: 1800, nota: 6.4, pot: 3, q: 1.3, sh: 1, ivs: [20, 5, 20, 20, 20, 20], bruto: 9000, de: 'a', para: 'b' }];
  const dz = V.dossieShiny(S, f, V.valorShiny(S, f, t), t);
  igual([dz.ficha.papel, dz.ficha.ivDoAtaqueQueUsa, dz.ficha.ivPorAtributo.ataque, dz.vendasDeShinyDaEspecie[0].gemas, dz.vendasDeShinyDaEspecie[0].ivPorAtributo.ataque, dz.vendasDeShinyDaEspecie[0].diasAntes, 'preco' in dz, JSON.stringify(dz).indexOf('"pedido"') < 0].join(' '), 'atacante físico 25 25 9000 5 1 false true', 'o dossiê leva a ficha com o IV por atributo e o papel, e as vendas da espécie; o preço pedido não vai');
  S.esperaVitrine = [{ k: 'feed', em: t }];
  const pag = (ls) => ({ aba: 'vitrine', total: 9000, pagina: 0, porPagina: 24, ordem: 'recentes', linhas: ls }), novo = Object.assign(an(preco, 700), { criadoEm: t - 5e3, compravelEm: t + 115e3 });
  igual(V.lerMercado(S, pag([novo]), t).length, 0, 'visto agora: não avisa');
  S.pendentes[700].comIa = true;
  S.esperaVitrine.push({ k: 'feed', em: t + 10e3 });
  igual(V.lerMercado(S, pag([novo]), t + 10e3).length, 0, '10 s depois, ainda lá, mas a IA não respondeu: espera');
  S.pendentes[700].ia = boa; S.esperaVitrine.push({ k: 'feed', em: t + 20e3 });
  igual(V.lerMercado(S, pag([novo]), t + 20e3).map((x) => x.chave).join(','), 'pechincha700', 'com a resposta da IA e o anúncio ainda lá, avisa');
  igual(/Avaliações de shiny[^\n]*\n[^\n]*Shiny Tyranitar Nv 2000[^\n]*IA [\d.]+ \(pessimista [\d.]+\); AVISEI\. IA: ok/.test(V.relatorioTxt(S, t + 20e3)), true, 'a avaliação aparece no relatório, com a IA e o resultado');
  const some = Object.assign(an(preco, 701), { criadoEm: t + 25e3 }), velho = Object.assign(an(999999, 702), { criadoEm: t - 600e3 });
  S.esperaVitrine.push({ k: 'feed', em: t + 30e3 }); V.lerMercado(S, pag([some, velho]), t + 30e3);
  S.esperaVitrine.push({ k: 'feed', em: t + 41e3 });
  igual(V.lerMercado(S, pag([velho]), t + 41e3).length, 0, 'anúncio de erro que o vendedor tira antes da conferência não vira aviso');
  igual(V.agendaLeitura('biafontenelle', t, { itens: t, meus: t, minhas: t, vendas: t, pvp: t, lista: t, economia: t, feed: t - 11e3 }, true, [], true).map((x) => x.chave).join(','), 'feed', 'com anúncio esperando conferência a lista de novos é lida de 10 em 10 s');
  igual(V.agendaLeitura('biafontenelle', t, { itens: t, meus: t, minhas: t, vendas: t, pvp: t, lista: t, economia: t, feed: t - 11e3 }, true, [], false).length, 0, 'sem nada esperando, de 20 em 20 s');
  const g = V.iaGasto({ ciclo: '2026-12-13', usd: 3.5, n: 100 }, t);
  igual([g.usd, V.iaGasto({ ciclo: '2026-11-13', usd: 9, n: 1 }, t).usd, V.iaCicloChave(Date.UTC(2027, 0, 13, 4)), V.iaCicloChave(Date.UTC(2027, 0, 13, 2))].join(' '), '3.5 0 2027-01-13 2026-12-13', 'o gasto da IA é contado pelo ciclo do crédito, que vira no dia 13 (hora de Brasília)');
  igual(Math.round(V.iaCusto({ input_tokens: 2000, output_tokens: 300 }) * 1e4) / 1e4, 0.014, 'custo de uma consulta típica: 1,4 centavo de dólar');
  const Hm = { desde: 0, avisou: 0 };
  igual([V.humanoPasso(Hm, 'clique', t), V.humanoPasso(Hm, 'clique', t + 30e3), V.humanoPasso(Hm, 'clique', t + 46e3), V.humanoPasso(Hm, 'clique', t + 5 * 60e3), V.humanoPasso(Hm, '', t + 6 * 60e3), V.humanoPasso(Hm, '', t + 7 * 60e3)].join('|'), '||avisar||voltou|', 'janela de humano: avisa depois de 45 s na tela, não repete antes de 30 min e avisa quando passa');
  igual(V.humanoTexto('avisar', 'CapivaraZen'), '🧍 CapivaraZen: o jogo abriu a janela "Confirme que você é humano". A conta pode ficar parada até você clicar nessa aba.', 'texto do aviso, com o nome da conta');
});


caso('31/12 10h52, relatórios dela depois de atualizar as 4 contas: a busca do Radar com IV mínimo aparecia sem o IV, o anúncio de item saía como pokemon ("TM Disk Piece Nv ? (P1)") e não dava para ver se a chave da IA entrou', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const t = Date.UTC(2026, 11, 31, 13, 52), S = V.estadoNovo(); S.nick = 'CoxinhaFria';
  igual(V.buscaTxt(S, { id: 3, on: true, tipo: 'pokemon', moeda: 'orb', precoOrb: 2000, busca: '+charmander', soShiny: true, notaMin: 6, ivSpAtkMin: 11, comprar: 1 }), 'Família de Charmander shiny, nota 6,0+, IV de SP.ATK 11+ até 2.000 Gemas'.replace('6,0', '6'), 'a busca real da CoxinhaFria (campo ivSpAtkMin, visto no estado dela) sai com o IV');
  igual(V.buscaTxt(S, { tipo: 'pokemon', moeda: 'orb', precoOrb: 2000, busca: '+larvitar', soShiny: true, notaMin: 6, ivAtkMin: 11 }), 'Família de Larvitar shiny, nota 6+, IV de ATK 11+ até 2.000 Gemas', 'e a de Ataque também');
  V.lerMercado(S, { aba: 'meus', linhas: [{ id: 1, tipo: 'item', itemId: 70013, qtd: 1, preco: 109, moeda: 'orb', ficha: { nome: 'Bicycle Fragment' } }, { id: 2, tipo: 'pokemon', preco: 75, moeda: 'orb', expiraEm: t, ficha: { nome: 'Charizard', level: 1532, nota: 3.74, potencia: 4, quality: 1.545 } }] }, t);
  const rel = V.relatorioTxt(S, t);
  igual(/\n1 Fragmento de Bicicleta a 109 Gemas/.test(rel) && !/Bicycle Fragment Nv \?/.test(rel), true, 'anúncio de item sai como item');
  igual(/Charizard Nv 1532 \(P4, Q 1,545, nota 3,74\) a 75 Gemas/.test(rel), true, 'e o de pokemon continua como pokemon');
  igual(/IA do aviso de shiny: sem chave nesta conta\./.test(rel), true, 'o estado da IA aparece no relatório');
});


caso('31/12 11h00, pergunta dela ("sobre o Capture Boost, eu só não entendi por que que tá desligado. Não era para estar automático isso?"): o fim do Capture da Twitch só chegava ao script das lives pela ponte do bot antigo, desligada desde 27/12; o vigia entrega o pedaço do estado no formato que as lives leem', () => {
  let V = null; globalThis.__pokeidleVigiaTeste = (x) => { V = x; };
  delete require.cache[require.resolve(path.join(RAIZ, 'pokeidle-vigia.user.js'))];
  require(path.join(RAIZ, 'pokeidle-vigia.user.js'));
  delete globalThis.__pokeidleVigiaTeste;
  const L = require(path.join(RAIZ, 'pokeidle-lives.user.js'));
  const t = Date.UTC(2026, 11, 31, 14, 0), H = 3600e3, S = V.estadoNovo();
  igual(V.bonusParaLives(S, t), '', 'sem o estado do jogo lido, nada é entregue');
  S.msgEm = t - 30e3;
  S.retrato = { twitch: { login: 'biafontenelle', vinculado: true, bonus: { xp: t + 4 * H, captura: 0, shiny: 0 }, recompensas: [{ tipo: 'xp', custo: 300 }], oficiais: [{ login: 'Rodil', ativo: true, aoVivo: true }] }, kick: { vinculado: true, bonus: { xp: t + H }, recompensas: [{ tipo: 'xp', custo: 200 }], oficiais: [{ slug: 'axt', ativo: true }] } };
  const d = L.lerEstadoJogo(JSON.stringify({ estado: JSON.parse(V.bonusParaLives(S, t)).estado }));
  igual([d.tw.fimXp, d.tw.fimCaptura, d.tw.canais.join(','), d.kk.fimXp, d.kk.custo].join(' '), [t + 4 * H, 0, 'rodil', t + H, 200].join(' '), 'o script das lives lê dali o fim do XP, o fim do Capture (0: sem bônus, caso real das 10h54), os canais e o custo');
  igual(L.capturaAutoQuer({ t, fim: d.tw.fimCaptura }, t, 0, d.tw.fimXp).quer, true, 'com a leitura de volta e o Capture em zero, o resgate automático volta a querer resgatar');
  igual(L.capturaAutoQuer(null, t, 0, d.tw.fimXp).motivo, 'sem leitura recente do jogo', 'sem a leitura era isto que travava');
  S.msgEm = t - 6 * 60e3;
  igual(V.bonusParaLives(S, t), '', 'jogo calado há mais de 5 minutos: não entrega estado velho');
  /* 31/12/2026 12h15, ela: "se eu puder mudar a Outland pro nível mais alto, o bot avisa por Telegram". CoxinhaFria na Outland 7 (Nv 1937):
     nada a fazer; ao cruzar o 2.000, avisa a 8. Conta fora da Outland não recebe aviso. */
  const SO = V.estadoNovo(); SO.nick = 'CoxinhaFria'; SO.level = 1937; SO.retrato = { huntSlug: 'furious_scizor', outlandTier: 107 };
  igual(V.seletorOutland(SO), null, 'sem a escada do jogo, não avisa');
  V.guardarOutland(SO, { outlandTiers: [{ tier: 106, numero: 6, nivel: 1500, mult: 1.5 }, { tier: 107, numero: 7, nivel: 1800, mult: 1.65 }, { tier: 108, numero: 8, nivel: 2000, mult: 1.85 }], hunts: [{ slug: 'furious_scizor', area: 'outland' }, { slug: 'mudkip_hoenn', area: 'hoenn' }] });
  igual(V.seletorOutland(SO), null, 'no nível 1.937 a Outland 7 é a mais alta: não avisa');
  SO.level = 2001;
  igual(V.seletorOutland(SO).texto, '🗺️ CoxinhaFria: a treinadora (Nv 2.001) já libera a Outland 8 (×1,85). O seletor está na 7 (×1,65): troque no Mapa, aba Outland.', 'cruzou o 2.000: avisa a Outland 8');
  igual(V.problemas(SO, t).some((x) => x.chave === 'outland108'), true, 'o aviso sai pelo relógio de problemas');
  SO.retrato.huntSlug = 'mudkip_hoenn';
  igual(V.seletorOutland(SO), null, 'caçando fora da Outland: não avisa');
});
