// ==UserScript==
// @name         PokeIdle: vigia (só leitura)
// @namespace    biafontenelle.pokeidle
// @version      0.2.0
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
// @run-at       document-start
// @noframes
// ==/UserScript==

(function () {
  'use strict';
  const VERSAO = '0.2.0';

  /* ===== O QUE ESTE SCRIPT É (28/12/2026) =====
     Decide: nada no jogo. Só lê e avisa.
     Pedido dela em 28/12/2026 10h16: "começa do zero", "reescreva cada linha", "fazer o script com o máximo de monitoramento possível
     e avisos no Telegram caso eu precise tomar alguma providência".
     Base: resposta da equipe no Discord em 28/12/2026 09h46, itens B e C ("script que lê minha conta no jogo e me avisa no Telegram").
     Regra do jogo desde 27/12/2026: nada de fora pode jogar, clicar, negociar ou mandar comandos.
     Por isso este arquivo não tem nenhuma chamada de envio pela conexão do jogo, nenhum clique e nenhum pedido ao servidor do jogo.
     As únicas saídas de rede são api.telegram.org (avisos) e hc-ping.com (sinal de vida do computador). */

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
  function capturaMerece(p) {
    if (!p) return false;
    return !!p.shiny || (Number(p.potencia) || 1) >= POTENCIA_AVISO || (typeof p.nota === 'number' && p.nota >= NOTA_AVISO);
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
    if (tipo === 'welcome' || tipo === 'estado') {
      let o = null; try { o = JSON.parse(txt); } catch (e) { return avisos; }
      fundirEstado(S, o.estado, agoraT);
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
        if (capturaMerece(ev.pokemon)) avisos.push({ chave: 'cap' + (ev.pokemon.id || agoraT), texto: textoCaptura(nick, ev) });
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
  const estadoNovo = () => ({ nick: '', level: 0, gold: null, orbs: null, xp: null, xpEm: 0, msgEm: 0, balls: {}, bolaEmUso: '', arremessoEm: 0, capturas: 0 });
  const diagNovo = () => ({ tipos: {}, eventos: {}, amostras: {} });

  if (typeof globalThis.__pokeidleVigiaTeste === 'function') {
    globalThis.__pokeidleVigiaTeste({ interpretar, problemas, fundirEstado, situacaoTxt, textoCaptura, textoCompra, textoVenda, capturaMerece, fichaTxt, ivTxt, estadoNovo, diagNovo, sinalQuer, linkSinalOk });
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
  GM_registerMenuCommand('Vigia: situação', () => { D.sinal = linkSinalOk(ler('sinalUrl', '')); alert(situacaoTxt(S, D, agora())); });
  GM_registerMenuCommand('Vigia: baixar diagnóstico (para mandar ao chat)', () => {
    const corpo = JSON.stringify({ versao: VERSAO, quando: new Date().toISOString(), situacao: situacaoTxt(S, D, agora()), diag: D }, null, 1);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([corpo], { type: 'application/json' }));
    a.download = 'vigia-diagnostico-' + (S.nick || 'conta') + '.json';
    a.click();
  });
})();
