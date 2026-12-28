// ==UserScript==
// @name         PokeIdle: vigia (só leitura)
// @namespace    biafontenelle.pokeidle
// @version      0.6.1
// @updateURL    https://raw.githubusercontent.com/beatrizfontenelle/testes/scripts/pokeidle-vigia.user.js
// @downloadURL  https://raw.githubusercontent.com/beatrizfontenelle/testes/scripts/pokeidle-vigia.user.js
// @description  Vigia das contas do PokeIdle da Bia: só escuta o que o jogo manda para a aba e avisa no Telegram. Não clica, não compra, não vende e não manda nada ao jogo.
// @match        https://pokeidle.io/app*
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        unsafeWindow
// @connect      api.telegram.org
// @connect      hc-ping.com
// @connect      api.github.com
// @run-at       document-start
// @noframes
// ==/UserScript==

(function () {
  'use strict';
  const VERSAO = '0.6.1';

  /* ===== O QUE ESTE SCRIPT É (28/12/2026) =====
     Decide: nada no jogo. Só lê e avisa.
     Pedido dela em 28/12/2026 10h16: "começa do zero", "reescreva cada linha", "fazer o script com o máximo de monitoramento possível
     e avisos no Telegram caso eu precise tomar alguma providência".
     Base: resposta da equipe no Discord em 28/12/2026 09h46, itens B e C ("script que lê minha conta no jogo e me avisa no Telegram").
     Regra do jogo desde 27/12/2026: nada de fora pode jogar, clicar, negociar ou mandar comandos.
     Por isso este arquivo não manda nada pela conexão do jogo, não clica e não faz pedido ao servidor do jogo.
     Desde a 0.4.0 ele também OLHA o que o próprio jogo envia (só o nome do tipo e uma amostra), repassando o dado sem mudar nada,
     para eu saber como o jogo pede as telas de Mercado e de ranking quando ela mesma abre.
     As únicas saídas de rede são api.telegram.org (avisos), hc-ping.com (sinal de vida do computador) e api.github.com (relatório no repositório privado dela). */

  /* ===== REGRAS DOS AVISOS (tudo o que dá para ajustar está aqui) ===== */
  const NOTA_AVISO = 3.5;              /* captura com nota a partir daqui vira aviso (mesmo corte do Auto Coleção dela) */
  const POTENCIA_AVISO = 4;            /* captura P4 ou P5 vira aviso */
  const PARADA_MIN = 20;               /* minutos sem ganhar XP para avisar que a conta parou */
  const MUDA_MIN = 5;                  /* minutos sem nenhuma mensagem do jogo para avisar que a conexão caiu */
  const BOLA_BAIXA = 500;              /* a bola em uso abaixo disto vira aviso */
  const REPETE_H = 6;                  /* o mesmo aviso de problema não repete antes de tantas horas */
  const SINAL_MIN = 2;                 /* de quantos em quantos minutos manda o sinal de vida ao Healthchecks */
  const MIN = 60e3, H = 60 * MIN;

  /* ===== FUNÇÕES PURAS (testadas fora do navegador) ===== */
  const fmt = (n) => Math.round(Number(n) || 0).toLocaleString('pt-BR');
  const virg = (n, casas) => String(Math.round(Number(n) * Math.pow(10, casas)) / Math.pow(10, casas)).replace('.', ',');
  const moedaTxt = (m) => (m === 'orb' ? 'Gemas' : 'Coins');
  const ORDEM_IV = ['hp', 'atk', 'def', 'spAtk', 'spDef', 'speed'];
  function ivTxt(ivs) {
    if (!ivs || typeof ivs !== 'object') return '';
    return 'IVs ' + ORDEM_IV.map((k) => Number(ivs[k]) || 0).join('/') + ' (HP/ATK/DEF/SP.ATK/SP.DEF/SPD)';
  }
  function fichaTxt(p) {
    const partes = ['P' + (p.potencia || 1)];
    if (p.quality) partes.push('Q ' + virg(p.quality, 3));
    if (typeof p.nota === 'number') partes.push('nota ' + virg(p.nota, 2));
    return (p.shiny ? 'Shiny ' : '') + (p.nome || 'pokemon') + ' Nv ' + (p.level || '?') + ' (' + partes.join(', ') + ')';
  }
  /* 0.3.0 (28/12/2026, diagnóstico dela das 11h24): o evento de captura não traz mais a nota nem o código do pokemon; traz "paraDepot" e
     "vendidoAuto". Quem separa a captura boa é o Auto Coleção dela no jogo (shiny, lendário e nota 3,5+): o que ele guarda vai para a
     Coleção (paraDepot falso). Por isso a captura guardada na Coleção vira aviso, além de shiny e P4+. */
  function capturaMerece(p, ev) {
    if (!p) return false;
    if (p.shiny || (Number(p.potencia) || 1) >= POTENCIA_AVISO || (typeof p.nota === 'number' && p.nota >= NOTA_AVISO)) return true;
    return !!ev && ev.paraDepot === false;
  }
  /* guarda até 2 amostras de cada tipo de mensagem para o diagnóstico; conversa do chat e mensagens repetitivas ficam de fora */
  const SEM_AMOSTRA = /^(chat|pong|batalha|amigos|bloqueios|guild)/;
  function amostrar(D, tipo, txt) {
    if (SEM_AMOSTRA.test(tipo)) return;
    if (tipo === 'estado' || tipo === 'welcome') {
      /* 0.5.1 (28/12/2026 19h52, ela achou a aba da principal travada): os nomes dos campos só são anotados nas primeiras 200 mensagens
         de estado; antes cada uma era aberta duas vezes, para sempre. */
      if ((D.tipos[tipo] || 0) > 200) return;
      let o = null; try { o = JSON.parse(txt); } catch (e) { return; }
      if (!D.chaves[tipo]) D.chaves[tipo] = {};
      for (const k of Object.keys(o)) D.chaves[tipo][k] = 1;
      for (const k of Object.keys(o.estado || {})) D.chaves[tipo]['estado.' + k] = 1;
      return;
    }
    /* 0.6.1 (28/12/2026 21h): as respostas do Mercado vêm todas com o tipo "market" e mudam pela aba; a amostra passa a ser por tipo e aba,
       e maior, senão só as duas primeiras telas que ela abriu ficavam guardadas. */
    const aba = txt.slice(0, 300).match(/"aba":"([^"]{1,30})"/), chave = tipo + (aba ? ':' + aba[1] : '');
    const l = D.porTipo[chave] || (D.porTipo[chave] = []);
    if (l.length < 2 && Object.keys(D.porTipo).length <= 80) l.push(semSegredo(txt.slice(0, /^(market|mercado|pvp)/.test(tipo) ? 7000 : 2500)));
  }
  function textoCaptura(nick, ev) {
    const p = ev.pokemon, iv = ivTxt(p.ivs);
    const destino = ev.paraDepot === true ? ' Foi para o Depot.' : ev.paraDepot === false ? ' Foi para a Coleção.' : '';
    return (p.shiny ? '✨✨ ' + nick + ' capturou um SHINY: ' : '🟢 ' + nick + ' capturou ') + fichaTxt(p) + (p.id ? ' #' + p.id : '') + '.' + (iv ? ' ' + iv + '.' : '') + destino;
  }
  function textoCompra(nick, ev) {
    return '🛒 ' + nick + ' comprou no RMT: ' + String(ev.descricao || 'anúncio ' + (ev.id || '?')) + ' por ' + fmt(ev.total || ev.preco || 0) + ' ' + moedaTxt(ev.moeda) + '. Me avise antes de mexer nele.';
  }
  function textoVenda(nick, ev) {
    return '💰 ' + nick + ' vendeu ' + String(ev.descricao || 'item') + ' por ' + fmt(ev.bruto || 0) + ' ' + moedaTxt(ev.moeda) + '.';
  }
  /* 0.4.0 (28/12/2026): achado do Radar do RMT. Decide: o texto do aviso. Pedido dela em 28/12 10h16: "agora vai ter que ter de compra
     também do radar do RMT", e toda indicação "com os detalhes". O formato veio do diagnóstico das 17h34 (mensagem "mercado.radar"). */
  function textoRadar(nick, a) {
    const f = a.ficha || {}, oque = a.tipo === 'pokemon' ? fichaTxt(f) : String(a.nome || f.nome || a.tipo || 'item') + (a.qtd ? ' x' + a.qtd : '');
    const iv = a.tipo === 'pokemon' ? ivTxt(f.ivs) : '';
    return '🎯 Radar da ' + nick + ' achou: ' + oque + ' por ' + fmt(a.preco) + ' ' + moedaTxt(a.moeda) + '.' + (iv ? ' ' + iv + '.' : '') +
      (a.compra ? ' O jogo entrou no sorteio por você; se comprar, me avise antes de mexer nele.' : ' Esta busca só avisa: se quiser, a compra é sua, no jogo.');
  }
  /* 0.4.0: retrato do estado da conta para o relatório no GitHub. Decide: o que do estado é guardado. Pedido dela em 28/12 10h18:
     "olhar a coleção de cada uma das contas, os itens que estão em cada uma das contas". O estado inteiro vem no "welcome"; depois o jogo
     manda só os campos que mudaram. Da coleção ficam os pokemon que podem valer anúncio; o resto vira contagem. */
  const SEM_RETRATO = { kyc: 1, pokedex: 1, selvagem: 1, dexMud: 1, pkMud: 1, pkParcial: 1, servidorAgora: 1, ondaSeq: 1, combateOndaSeq: 1 };
  function guardarEstado(S, e, inteiro) {
    if (!e || typeof e !== 'object') return;
    if (inteiro || !S.retrato) S.retrato = {};
    for (const k of Object.keys(e)) {
      if (k === 'pkMud' || k === 'pkParcial') { S.pkMudAmostra = JSON.stringify(e[k]).slice(0, 1500); continue; }
      if (!SEM_RETRATO[k]) S.retrato[k] = e[k];
    }
  }
  function pokemonVale(p) {
    return !!p && (!!p.shiny || (Number(p.potencia) || 1) >= POTENCIA_AVISO || (typeof p.nota === 'number' && p.nota >= NOTA_AVISO) || !!p.lendario || !!p.mega);
  }
  function retratoTxt(S, agoraT) {
    const r = Object.assign({}, S.retrato || {}), todos = Array.isArray(r.pokemons) ? r.pokemons : [];
    r.pokemons = todos.filter(pokemonVale).slice(0, 600);
    return JSON.stringify({ versao: VERSAO, quando: new Date(agoraT).toISOString(), nick: S.nick, pokemonsTotal: todos.length, pokemonsGuardados: r.pokemons.length, pvpMensal: S.pvpMensal || null, pkMudAmostra: S.pkMudAmostra || null, estado: r });
  }
  /* 0.4.1 (28/12/2026): a 0.4.0 guardou no diagnóstico a mensagem de entrada do jogo ("hello"), que leva o código da sessão dela.
     Erro meu, visto na primeira leitura. Agora a mensagem de entrada não é guardada e todo campo com cara de segredo é trocado. */
  function semSegredo(txt) {
    return String(txt).replace(/"([^"]*(?:token|senha|password|secret|chave|sid|dispositivo|device|cookie|auth)[^"]*)"\s*:\s*"[^"]*"/gi, '"$1":"[oculto]"').replace(/eyJ[A-Za-z0-9_-]{20,}(?:\.[A-Za-z0-9_-]+)*/g, '[oculto]');
  }
  /* 0.4.0: olha o que o próprio jogo envia. Decide: nada. Só conta o tipo e guarda uma amostra curta; texto de chat não é guardado. */
  function olharSaida(D, dado) {
    if (typeof dado !== 'string' || dado.charAt(0) !== '{') return;
    const m = dado.slice(0, 60).match(/^\{"t":"([^"]{1,40})"/), tipo = m ? m[1] : '?';
    D.saida[tipo] = (D.saida[tipo] || 0) + 1;
    if (/^(chat|hello|login|auth|sessao|conta)/.test(tipo)) return;
    const limpo = semSegredo(dado).slice(0, 500);
    const l = D.saidaAmostra[tipo] || (D.saidaAmostra[tipo] = []);
    if (l.length < 3 && l.indexOf(limpo) < 0 && Object.keys(D.saidaAmostra).length <= 120) l.push(limpo);
  }
  /* estado novo a partir do antigo e de um pedaço de estado que o jogo mandou */
  function fundirEstado(S, e, agoraT) {
    if (!e || typeof e !== 'object') return S;
    if (e.nick) S.nick = String(e.nick);
    if (typeof e.level === 'number') S.level = e.level;
    if (typeof e.gold === 'number') S.gold = e.gold;
    if (typeof e.orbs === 'number') S.orbs = e.orbs;
    if (typeof e.xp === 'number') { if (S.xp === null || e.xp > S.xp) S.xpEm = agoraT; S.xp = e.xp; }
    if (e.balls && typeof e.balls === 'object') {
      for (const k of Object.keys(e.balls)) {
        const antes = S.balls[k], depois = Number(e.balls[k]) || 0;
        if (typeof antes === 'number' && depois < antes) { S.bolaEmUso = k; S.arremessoEm = agoraT; }
        S.balls[k] = depois;
      }
    }
    return S;
  }
  /* lê uma mensagem do jogo e devolve a lista de avisos: { chave, texto }. Não muda nada fora de S e D. */
  function interpretar(txt, S, D, agoraT) {
    const avisos = [];
    if (typeof txt !== 'string' || txt.charAt(0) !== '{') return avisos;
    S.msgEm = agoraT;
    const mt = txt.slice(0, 40).match(/^\{"t":"([^"]{1,40})"/), tipo = mt ? mt[1] : '?';
    D.tipos[tipo] = (D.tipos[tipo] || 0) + 1;
    try { amostrar(D, tipo, txt); } catch (e) { /* nada */ }
    if (tipo === 'welcome' || tipo === 'estado') {
      let o = null; try { o = JSON.parse(txt); } catch (e) { return avisos; }
      fundirEstado(S, o.estado, agoraT);
      guardarEstado(S, o.estado, tipo === 'welcome');
      return avisos;
    }
    if (tipo === 'mercado.radar') {
      let o = null; try { o = JSON.parse(txt); } catch (e) { return avisos; }
      for (const a of o.achados || []) if (a && a.id) avisos.push({ chave: 'radar' + a.id, texto: textoRadar(S.nick || 'conta', a) });
      return avisos;
    }
    if (tipo === 'pvpMensal') {
      let o = null; try { o = JSON.parse(txt); } catch (e) { return avisos; }
      S.pvpMensal = { lidoEm: agoraT, mes: o.mes, fimEm: o.fimEm, pool: o.pool, faixas: o.faixas, eu: o.eu, total: o.tabela && o.tabela.total };
      return avisos;
    }
    if (tipo !== 'batalha') return avisos;
    if (txt.indexOf('"k":"capturado"') < 0 && txt.indexOf('"k":"market') < 0 && txt.indexOf('"shiny":true') < 0) {
      if (D.amostraBatalha === undefined) D.amostraBatalha = txt.slice(0, 600);
      return avisos;
    }
    let o = null; try { o = JSON.parse(txt); } catch (e) { return avisos; }
    const nick = S.nick || 'conta';
    for (const ev of o.ev || []) {
      if (!ev || !ev.k) continue;
      D.eventos[ev.k] = (D.eventos[ev.k] || 0) + 1;
      if (D.amostras[ev.k] === undefined && Object.keys(D.amostras).length < 60) D.amostras[ev.k] = JSON.stringify(ev).slice(0, 900);
      if (ev.k === 'capturado' && ev.pokemon) {
        S.capturas += 1;
        if (capturaMerece(ev.pokemon, ev)) avisos.push({ chave: 'cap' + (ev.pokemon.id || agoraT + '_' + S.capturas), texto: textoCaptura(nick, ev) });
      } else if (ev.k === 'bola' && ev.shiny && ev.sucesso) {
        avisos.push({ chave: 'shinybola' + Math.floor(agoraT / MIN), texto: '✨✨ SHINY CAPTURADO na ' + nick + '! A ficha vem na mensagem seguinte.' });
      } else if (ev.k === 'marketComprado') {
        avisos.push({ chave: 'compra' + (ev.id || agoraT), texto: textoCompra(nick, ev) });
      } else if (ev.k === 'marketVendido') {
        avisos.push({ chave: 'venda' + (ev.id || '') + String(ev.descricao || '') + (ev.bruto || 0) + Math.floor(agoraT / MIN), texto: textoVenda(nick, ev) });
      }
    }
    return avisos;
  }
  /* problemas que dependem do relógio: conta parada, conexão muda, bola acabando */
  function problemas(S, agoraT) {
    const out = [], nick = S.nick || 'conta';
    if (!S.nick) return out;
    if (S.msgEm && agoraT - S.msgEm > MUDA_MIN * MIN) out.push({ chave: 'muda', texto: '⚠️ ' + nick + ': há ' + Math.round((agoraT - S.msgEm) / MIN) + ' min o jogo não manda nada para a aba. A conexão pode ter caído: olhe a aba e, se preciso, dê F5.' });
    else if (S.xpEm && agoraT - S.xpEm > PARADA_MIN * MIN) out.push({ chave: 'parada', texto: '⚠️ ' + nick + ': há ' + Math.round((agoraT - S.xpEm) / MIN) + ' min sem ganhar XP. Confira se a conta está caçando (pode estar no Centro, na Torre ou sem bola).' });
    const b = S.bolaEmUso;
    if (b && typeof S.balls[b] === 'number' && S.balls[b] < BOLA_BAIXA && agoraT - (S.arremessoEm || 0) < 30 * MIN) out.push({ chave: 'bola', texto: '⚠️ ' + nick + ': a bola em uso está em ' + fmt(S.balls[b]) + '. Confira o Repor itens.' });
    return out;
  }
  function situacaoTxt(S, D, agoraT) {
    const idade = (t) => (t ? Math.round((agoraT - t) / MIN) + ' min' : 'nunca');
    return [
      'Vigia ' + VERSAO + ' (só leitura)',
      'Conta: ' + (S.nick || 'ainda não li') + (S.level ? ', treinadora Nv ' + S.level : ''),
      'Gemas: ' + (S.orbs === null ? '?' : fmt(S.orbs)) + '; Coins: ' + (S.gold === null ? '?' : fmt(S.gold)),
      'Última mensagem do jogo há ' + idade(S.msgEm) + '; último ganho de XP há ' + idade(S.xpEm),
      'Capturas vistas desde que a aba abriu: ' + S.capturas,
      'Sinal de vida (Healthchecks): ' + (D.sinal ? 'link colado' : 'sem link'),
      'Mensagens por tipo: ' + Object.keys(D.tipos).map((k) => k + ' ' + D.tipos[k]).join(', '),
      'Eventos de batalha vistos: ' + (Object.keys(D.eventos).map((k) => k + ' ' + D.eventos[k]).join(', ') || 'nenhum com captura, Mercado ou shiny')
    ].join('\n');
  }
  /* ===== SINAL DE VIDA (0.2.0, 28/12/2026) =====
     Decide: quando mandar o sinal ao Healthchecks. Pedido dela em 28/12/2026 10h32: "se o computador de alguma forma caiu, desconectou,
     acabou a bateria ... isso daí tem que voltar a funcionar também". O sinal só sai enquanto o jogo fala com a aba; se o computador,
     a internet, o navegador ou a conexão do jogo caem, o sinal para e o Healthchecks avisa. */
  const linkSinalOk = (u) => /^https:\/\/hc-ping\.com\/[A-Za-z0-9\/_-]+$/.test(String(u || ''));
  function sinalQuer(S, agoraT, ultimo) {
    return !!S.msgEm && agoraT - S.msgEm < MUDA_MIN * MIN && agoraT - (ultimo || 0) >= SINAL_MIN * MIN - 5e3;
  }
  /* ===== COMANDO "exportar" PELO TELEGRAM (0.5.0, 28/12/2026) =====
     Decide: quais mensagens dela no Telegram viram pedido de gravar o relatório. Pedido dela em 28/12/2026 19h28:
     "não tá funcionando o comando exportar tudo no telegram?". Só vale mensagem do chat dela. As 4 contas leem a mesma fila do bot,
     por isso nenhuma apaga uma mensagem da fila antes de ela ter 2 minutos: dá tempo de as quatro verem. */
  function comandosNovos(lista, visto, agoraS, chat) {
    let maior = typeof visto === 'number' ? visto : null, velho = null;
    const pedidos = [];
    for (const u of lista || []) {
      const m = u && u.message, id = u && u.update_id;
      if (typeof id !== 'number') continue;
      if (m && m.date && agoraS - m.date > 120 && (velho === null || id > velho)) velho = id;
      if (visto === null || visto === undefined || id <= visto) { if (maior === null || id > maior) maior = id; continue; }
      if (maior === null || id > maior) maior = id;
      if (!m || !m.chat || String(m.chat.id) !== String(chat)) continue;
      if (/^\s*\/?(exportar|relat[oó]rio)(\s|$)/i.test(String(m.text || ''))) pedidos.push({ id, texto: String(m.text).trim().slice(0, 60) });
    }
    return { pedidos: visto === null || visto === undefined ? [] : pedidos, visto: maior, confirmar: velho === null ? null : velho + 1 };
  }
  /* ===== UMA RESPOSTA SÓ PARA O "exportar" (0.6.0, 28/12/2026) =====
     Decide: quem responde no Telegram e com que texto. Pedido dela em 28/12/2026 20h35: "quando eu mandar exportar tudo, eu não quero
     que fique mandando individualmente"; "antes a mensagem só vinha tipo solicitei os relatórios, aí depois aparecia um checkzinho verde".
     Todas as contas gravam caladas; só a principal fala: uma mensagem ao receber o pedido e uma com o resultado das 4. */
  const PRINCIPAL = 'biafontenelle', CONTAS = ['biafontenelle', 'CapivaraZen', 'CoxinhaFria', 'Vortek77'];
  function resumoExportar(horas, pedidoMs) {
    const hm = (t) => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + 'h' + String(d.getMinutes()).padStart(2, '0'); };
    const faltou = CONTAS.filter((n) => !(horas[n] && horas[n] >= pedidoMs - 90e3));
    if (!faltou.length) return '✅ Relatórios das ' + CONTAS.length + ' contas no GitHub.';
    return '⚠️ Relatórios no GitHub: ' + (CONTAS.length - faltou.length) + ' de ' + CONTAS.length + '. Faltou ' +
      faltou.map((n) => n + (horas[n] ? ' (último às ' + hm(horas[n]) + ')' : ' (nunca gravou)')).join(', ') + '. Confira se a aba está aberta e se a vigia dela está na versão ' + VERSAO + ' ou mais nova.';
  }
  const estadoNovo = () => ({ nick: '', level: 0, gold: null, orbs: null, xp: null, xpEm: 0, msgEm: 0, balls: {}, bolaEmUso: '', arremessoEm: 0, capturas: 0 });
  const diagNovo = () => ({ tipos: {}, eventos: {}, amostras: {}, porTipo: {}, chaves: {}, saida: {}, saidaAmostra: {} });
  function diagnosticoTxt(S, D, agoraT) {
    return JSON.stringify({ versao: VERSAO, quando: new Date(agoraT).toISOString(), situacao: situacaoTxt(S, D, agoraT), estado: { nick: S.nick, level: S.level, gold: S.gold, orbs: S.orbs, balls: S.balls, capturas: S.capturas }, diag: D }, null, 1);
  }

  if (typeof globalThis.__pokeidleVigiaTeste === 'function') {
    globalThis.__pokeidleVigiaTeste({ interpretar, problemas, fundirEstado, situacaoTxt, textoCaptura, textoCompra, textoVenda, capturaMerece, fichaTxt, ivTxt, estadoNovo, diagNovo, sinalQuer, linkSinalOk, amostrar, diagnosticoTxt, textoRadar, guardarEstado, retratoTxt, pokemonVale, olharSaida, semSegredo, comandosNovos, resumoExportar });
    return;
  }

  /* ===== NAVEGADOR ===== */
  const agora = () => Date.now();
  const S = estadoNovo(), D = diagNovo();
  const ler = (k, padrao) => { try { const v = GM_getValue(k, null); return v === null || v === undefined ? padrao : v; } catch (e) { return padrao; } };
  const gravar = (k, v) => { try { GM_setValue(k, v); } catch (e) { /* nada */ } };

  /* ===== TELEGRAM (uma função de envio; fila com intervalo para não estourar o limite) ===== */
  const fila = []; let enviando = false;
  function enviar(texto) {
    const token = String(ler('tgToken', '') || ''), chat = String(ler('tgChat', '') || '');
    if (!token || !chat) return false;
    fila.push(String(texto).slice(0, 3900));
    if (!enviando) proximo();
    return true;
  }
  function proximo() {
    const texto = fila.shift();
    if (texto === undefined) { enviando = false; return; }
    enviando = true;
    const token = String(ler('tgToken', '') || ''), chat = String(ler('tgChat', '') || '');
    const fim = () => setTimeout(proximo, 1500);
    try {
      GM_xmlhttpRequest({
        method: 'POST', url: 'https://api.telegram.org/bot' + token + '/sendMessage', timeout: 20000,
        headers: { 'Content-Type': 'application/json' },
        data: JSON.stringify({ chat_id: chat, text: texto, disable_web_page_preview: true }),
        onload: fim, onerror: fim, ontimeout: fim
      });
    } catch (e) { fim(); }
  }
  /* cada aviso sai uma vez só: a chave fica guardada, inclusive depois de recarregar a aba */
  function avisarUmaVez(chave, texto, validadeMs) {
    const ja = ler('avisados', {}), t = agora();
    if (ja[chave] && t - ja[chave] < validadeMs) return;
    if (!enviar(texto)) return;
    ja[chave] = t;
    for (const k of Object.keys(ja)) if (t - ja[k] > 3 * 24 * H) delete ja[k];
    gravar('avisados', ja);
  }

  /* ===== ESCUTA DA CONEXÃO DO JOGO (só acrescenta um ouvinte; o envio do jogo não é tocado) ===== */
  function receber(dado) {
    let avisos = [];
    try { avisos = interpretar(dado, S, D, agora()); } catch (e) { /* nada */ }
    for (const a of avisos) avisarUmaVez((S.nick || '') + '|' + a.chave, a.texto, 3 * 24 * H);
  }
  try {
    const W = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    const P = W.WebSocket && W.WebSocket.prototype;
    if (P) {
      const addOrig = P.addEventListener;
      const escutar = (ws) => {
        if (ws.__vigia) return;
        try { Object.defineProperty(ws, '__vigia', { value: true }); } catch (e) { return; }
        if (!/pokeidle\.io/.test(String(ws.url || ''))) return;
        addOrig.call(ws, 'message', (e) => receber(e.data));
      };
      P.addEventListener = function (tipo, fn, op) { escutar(this); return addOrig.call(this, tipo, fn, op); };
      const enviarDoJogo = P.send;
      P.send = function (dado) {
        try { if (this.__vigia && /pokeidle\.io/.test(String(this.url || ''))) olharSaida(D, dado); } catch (e) { /* nada */ }
        return enviarDoJogo.call(this, dado);
      };
      const d = Object.getOwnPropertyDescriptor(P, 'onmessage');
      if (d && d.set) Object.defineProperty(P, 'onmessage', { configurable: true, enumerable: true, get() { return d.get.call(this); }, set(fn) { escutar(this); d.set.call(this, fn); } });
    }
  } catch (e) { /* nada */ }

  /* ===== RELÓGIO: problemas e sinal de vida ===== */
  setInterval(() => {
    let ps = [];
    try { ps = problemas(S, agora()); } catch (e) { /* nada */ }
    for (const p of ps) avisarUmaVez((S.nick || '') + '|' + p.chave, p.texto, REPETE_H * H);
    if (S.nick && !ler('ligou_' + S.nick + '_' + new Date().toDateString(), false)) {
      gravar('ligou_' + S.nick + '_' + new Date().toDateString(), true);
      enviar('👁️ Vigia ' + VERSAO + ' ligada na ' + S.nick + ' (só leitura). Gemas: ' + (S.orbs === null ? '?' : fmt(S.orbs)) + '.');
    }
  }, MIN);

  /* ===== GITHUB (0.3.0, 28/12/2026) =====
     Decide: nada. Grava o diagnóstico e a situação no repositório privado dela, para o chat ler sem exportação à mão.
     Pedido dela em 28/12/2026 10h28: "a parte dos relatórios é a mesma ideia do GitHub lá ... deixar tudo automático.
     Eu não vou ficar fazendo exportação manual". A chave fica só no Tampermonkey deste navegador. */
  const GH_REPO = 'beatrizfontenelle/relatorios', GH_RAMO = 'main', GH_MIN = 15;
  const ghChave = () => String(ler('ghChave', '') || '');
  function ghB64(texto) {
    const u = new TextEncoder().encode(texto), N = 0x2000 * 3; let out = '';
    for (let i = 0; i < u.length; i += N) out += btoa(String.fromCharCode.apply(null, u.subarray(i, i + N)));
    return out;
  }
  const ghUrl = (caminho) => 'https://api.github.com/repos/' + GH_REPO + '/contents/' + String(caminho).split('/').map(encodeURIComponent).join('/');
  function ghSubir(caminho, texto, msg, fim) {
    const chave = ghChave();
    if (!chave) return fim({ ok: false, motivo: 'sem a chave do GitHub' });
    const cab = { Authorization: 'Bearer ' + chave, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' };
    const por = (sha, vez) => GM_xmlhttpRequest({
      method: 'PUT', url: ghUrl(caminho), headers: cab, timeout: 60000,
      data: JSON.stringify(Object.assign({ message: msg, content: ghB64(texto), branch: GH_RAMO }, sha ? { sha } : {})),
      onload: (r) => {
        if (r.status === 200 || r.status === 201) return fim({ ok: true, motivo: '' });
        if ((r.status === 409 || r.status === 422) && vez < 2) return pegar(vez + 1);
        fim({ ok: false, motivo: r.status === 401 ? 'a chave do GitHub não vale mais (401)' : r.status === 403 || r.status === 404 ? 'a chave não tem permissão de escrita no repositório (' + r.status + ')' : 'o GitHub respondeu ' + r.status });
      },
      onerror: () => fim({ ok: false, motivo: 'falha de rede com o GitHub' }), ontimeout: () => fim({ ok: false, motivo: 'o GitHub demorou demais' })
    });
    const pegar = (vez) => GM_xmlhttpRequest({
      method: 'GET', url: ghUrl(caminho) + '?ref=' + GH_RAMO, headers: cab, timeout: 30000,
      onload: (r) => { let sha = ''; try { sha = r.status === 200 ? JSON.parse(r.responseText).sha || '' : ''; } catch (e) { /* nada */ } por(sha, vez); },
      onerror: () => fim({ ok: false, motivo: 'falha de rede com o GitHub' }), ontimeout: () => fim({ ok: false, motivo: 'o GitHub demorou demais' })
    });
    try { pegar(0); } catch (e) { fim({ ok: false, motivo: 'não consegui preparar o arquivo' }); }
  }
  function ghUltimaGravacao(caminho, fim) {
    try {
      GM_xmlhttpRequest({
        method: 'GET', timeout: 30000, url: 'https://api.github.com/repos/' + GH_REPO + '/commits?sha=' + GH_RAMO + '&per_page=1&path=' + encodeURIComponent(caminho),
        headers: { Authorization: 'Bearer ' + ghChave(), Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
        onload: (r) => { let t = null; try { t = Date.parse(JSON.parse(r.responseText)[0].commit.committer.date) || null; } catch (e) { /* nada */ } fim(t); },
        onerror: () => fim(null), ontimeout: () => fim(null)
      });
    } catch (e) { fim(null); }
  }
  function ghDiagnostico(motivo, fim) {
    if (!S.nick) return (fim || (() => {}))({ ok: false, motivo: 'ainda não li o nome da conta' });
    ghSubir('vigia/' + S.nick + '/diagnostico.json', diagnosticoTxt(S, D, agora()), 'vigia ' + VERSAO + ' ' + S.nick + ', ' + motivo, (r) => {
      if (r.ok) gravar('ghUltimo', agora());
      if (r.ok && S.retrato) ghSubir('vigia/' + S.nick + '/estado.json', retratoTxt(S, agora()), 'vigia ' + VERSAO + ' ' + S.nick + ', estado', () => {});
      if (fim) fim(r);
    });
  }
  let ghEm = agora() - (GH_MIN - 3) * MIN;
  setInterval(() => { if (ghChave() && S.nick && agora() - ghEm >= GH_MIN * MIN) { ghEm = agora(); ghDiagnostico('automático'); } }, MIN);

  let tgConfirmar = null;
  setInterval(() => {
    const token = String(ler('tgToken', '') || ''), chat = String(ler('tgChat', '') || '');
    if (!token || !chat || !S.nick) return;
    try {
      GM_xmlhttpRequest({
        method: 'GET', timeout: 20000,
        url: 'https://api.telegram.org/bot' + token + '/getUpdates?timeout=0&allowed_updates=%5B%22message%22%5D' + (tgConfirmar ? '&offset=' + tgConfirmar : ''),
        onload: (r) => {
          let o = null; try { o = JSON.parse(r.responseText); } catch (e) { return; }
          if (!o || !o.ok) return;
          const c = comandosNovos(o.result, ler('tgVisto', null), Math.floor(agora() / 1000), chat);
          gravar('tgVisto', c.visto === null ? 0 : c.visto);
          tgConfirmar = c.confirmar;
          if (!c.pedidos.length) return;
          const pedidoMs = agora();
          ghDiagnostico('pedido pelo Telegram');
          if (S.nick !== PRINCIPAL) return;
          enviar('📁 Mandando os relatórios das ' + CONTAS.length + ' contas para o GitHub (até 1 minuto).');
          setTimeout(() => {
            const horas = {}; let falta = CONTAS.length;
            CONTAS.forEach((n) => ghUltimaGravacao('vigia/' + n + '/diagnostico.json', (t) => { horas[n] = t; falta -= 1; if (!falta) enviar(resumoExportar(horas, pedidoMs)); }));
          }, 55e3);
        }
      });
    } catch (e) { /* nada */ }
  }, 30e3);

  let sinalEm = 0;
  setInterval(() => {
    const link = String(ler('sinalUrl', '') || '');
    if (!linkSinalOk(link) || !sinalQuer(S, agora(), sinalEm)) return;
    sinalEm = agora();
    try { GM_xmlhttpRequest({ method: 'GET', url: link, timeout: 15000 }); } catch (e) { /* nada */ }
  }, 30e3);

  /* ===== MENU DO TAMPERMONKEY ===== */
  GM_registerMenuCommand('Vigia: colar link do Healthchecks (computador desligado)', () => {
    const u = prompt('Cole o link de ping desta conta no Healthchecks (começa com https://hc-ping.com/). Vazio desliga.', String(ler('sinalUrl', '') || ''));
    if (u === null) return;
    if (u.trim() && !linkSinalOk(u.trim())) { alert('Isso não parece um link do Healthchecks. Nada foi mudado.'); return; }
    gravar('sinalUrl', u.trim());
    alert(u.trim() ? 'Guardado. O sinal sai a cada ' + SINAL_MIN + ' min enquanto o jogo fala com a aba.' : 'Sinal de vida desligado.');
  });
  GM_registerMenuCommand('Vigia: colar token e chat do Telegram', () => {
    const tk = prompt('Cole o token do bot do Telegram (fica guardado só neste navegador):', '');
    if (tk) gravar('tgToken', tk.trim());
    const ch = prompt('Cole o número do chat do Telegram:', String(ler('tgChat', '') || ''));
    if (ch) gravar('tgChat', ch.trim());
    alert(ler('tgToken', '') && ler('tgChat', '') ? 'Guardado. Use "Vigia: testar Telegram".' : 'Faltou o token ou o chat.');
  });
  GM_registerMenuCommand('Vigia: testar Telegram', () => {
    alert(enviar('👁️ Teste da vigia ' + VERSAO + ' na ' + (S.nick || 'conta ainda não lida') + '.') ? 'Mandei. Olhe o Telegram.' : 'Falta colar o token e o chat.');
  });
  GM_registerMenuCommand('Vigia: colar a chave do GitHub (relatório automático)', () => {
    const txt = (prompt('Cole a chave do GitHub que escreve no repositório privado "relatorios" (começa com github_pat_). Fica guardada só neste navegador. Vazio desliga.') || '').trim();
    if (!txt) { gravar('ghChave', ''); alert('Envio ao GitHub desligado.'); return; }
    if (!/^(github_pat_[A-Za-z0-9_]{30,}|ghp_[A-Za-z0-9]{30,})$/.test(txt)) { alert('Isso não parece uma chave do GitHub. Nada foi guardado.'); return; }
    gravar('ghChave', txt);
    ghDiagnostico('primeiro envio', (r) => alert(r.ok ? 'Chave guardada e testada: gravei o diagnóstico no repositório. A partir de agora vai sozinho a cada ' + GH_MIN + ' min.' : 'Guardei a chave, mas o envio falhou: ' + r.motivo + '.'));
  });
  GM_registerMenuCommand('Vigia: gravar o relatório agora no GitHub', () => ghDiagnostico('pedido dela', (r) => alert(r.ok ? 'Gravado agora. Pode pedir ao chat para ler.' : 'Não gravei: ' + r.motivo + '.')));
  GM_registerMenuCommand('Vigia: situação', () => { D.sinal = linkSinalOk(ler('sinalUrl', '')); alert(situacaoTxt(S, D, agora())); });
  GM_registerMenuCommand('Vigia: baixar diagnóstico (para mandar ao chat)', () => {
    const corpo = diagnosticoTxt(S, D, agora());
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([corpo], { type: 'application/json' }));
    a.download = 'vigia-diagnostico-' + (S.nick || 'conta') + '.json';
    a.click();
  });
})();
