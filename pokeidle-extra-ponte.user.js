// ==UserScript==
// @name         PokeIdle: ponte das extras
// @namespace    biafontenelle.pokeidle
// @version      1.20
// @updateURL    https://raw.githubusercontent.com/beatrizfontenelle/testes/scripts/pokeidle-extra-ponte.user.js
// @downloadURL  https://raw.githubusercontent.com/beatrizfontenelle/testes/scripts/pokeidle-extra-ponte.user.js
// @description  Ponte das contas extras do PokeIdle da Bia: Telegram, GitHub e sinal de vida. O histórico das versões fica no git.
// @match        https://pokeidle.io/*
// @run-at       document-start
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @connect      api.telegram.org
// @connect      api.github.com
// @connect      hc-ping.com
// ==/UserScript==

(function () {
  'use strict';
  const VERSAO = '1.20';

  const TOKEN_DO_ARQUIVO = 'COLE_AQUI_O_TOKEN', CHAT_DO_ARQUIVO = '1451127393';
  // 1.3: o token e o chat ficam guardados no Tampermonkey deste perfil. Se o arquivo vier sem eles (cópia do Projeto), usa os guardados; se vier com eles, guarda.
  const guardado = (chave, doArquivo) => { try { if (!/^COLE_AQUI/.test(doArquivo)) { GM_setValue(chave, doArquivo); return doArquivo; } return String(GM_getValue(chave, '') || ''); } catch (e) { return /^COLE_AQUI/.test(doArquivo) ? '' : doArquivo; } };
  const TOKEN = guardado('tgToken', TOKEN_DO_ARQUIVO), CHAT = guardado('tgChat', CHAT_DO_ARQUIVO);
  const CONFIGURADO = !!TOKEN && !!CHAT;
  const CONTA_PRINCIPAL = 'biafontenelle';
  const LER_A_CADA_MS = 5000;   // lê o quadro no máximo a cada 5 s, no ritmo dos pulsos que a página manda
  const LEITURA_PRESA_MS = 25000; // 1.3: pedido sem resposta nenhuma há 25 s (o tempo limite dele é 15 s): solta a leitura
  const PARADA_AVISA_MS = 5 * 60e3; // 1.3: leitura que volta depois de 5 minutos parada vira aviso
  const PRINCIPAL_MUDA_MS = 50 * 60e3; // 1.3: a principal publica pelo menos um pulso a cada 30 minutos; 50 sem nada novo vira aviso
  const vistos = new Set();
  let conta = '', ocupado = false, pedidoN = 0, ultimaLeitura = 0, leituras = 0, falhas = 0, status = 0, erro = '', ultimoN = Number(GM_getValue('ultimoN', -1));
  let semLerDesde = 0, avisouParada = false, ultimoPulsoPagina = 0, avisouPrincipal = false, painelVistoEm = 0, ghQuadro = { etag: '', sinais: null };
  // 1.7: shiny e sorteio ganho que falham no Telegram ficam guardados e saem de novo até 12 h depois, com a hora original na frente
  const RX_IMPORTANTE = /SHINY|comprou |Vendeu /;
  const PEND_VALIDADE = 12 * 3600e3;
  const pendentesTg = (GM_getValue('tgPendentes', []) || []).filter((x) => x && x.texto && Date.now() - (x.em || 0) < PEND_VALIDADE);
  let pendTentativas = 0, pendProxima = 0, pendEnviando = false;
  function horaCurta(t) {
    const d = new Date(t), hh = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    return d.toDateString() === new Date().toDateString() ? hh : String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + ' ' + hh;
  }
  function mandar(texto, silencioso, em, cb, teclado) {
    if (!CONFIGURADO) return cb && cb(false);
    em = em || Date.now();
    const atrasado = Date.now() - em > 5 * 60e3;
    let feito = false;
    const fim = (status) => {
      if (feito) return; feito = true;
      if (status === 200) { if (pendTentativas) { pendTentativas = 0; pendProxima = 0; } return cb && cb(true); }
      console.warn('[ponte das extras] Telegram', status);
      const definitivo = status === 400 || status === 401 || status === 403 || status === 404;
      if (!cb && !definitivo && RX_IMPORTANTE.test(String(texto))) { // envio novo que falhou: guarda (o reenvio cuida de si mesmo pelo cb)
        if (pendentesTg.length >= 30) pendentesTg.shift();
        pendentesTg.push(Object.assign({ texto, silencioso: !!silencioso, em }, teclado ? { teclado } : {}));
        GM_setValue('tgPendentes', pendentesTg);
        pendTentativas++; pendProxima = Date.now() + Math.min(5 * 60e3, 30e3 * Math.pow(2, pendTentativas - 1));
      }
      if (cb) cb(false, definitivo);
    };
    GM_xmlhttpRequest({
      method: 'POST', url: 'https://api.telegram.org/bot' + TOKEN + '/sendMessage', timeout: 20000,
      headers: { 'Content-Type': 'application/json' },
      data: JSON.stringify(Object.assign({ chat_id: CHAT, text: (atrasado ? '⏱ ' + horaCurta(em) + ' ' : '') + texto, disable_notification: !!silencioso }, teclado ? { reply_markup: { inline_keyboard: teclado } } : {})),
      onload: (r) => fim(r.status),
      onerror: () => fim(0), ontimeout: () => fim(0), onabort: () => fim(0),
      onloadend: (r) => fim((r && r.status) || 0),
    });
  }
  function reenviarPendentes() {
    if (pendEnviando || !pendentesTg.length || Date.now() < pendProxima) return;
    pendEnviando = true;
    const x = pendentesTg[0];
    mandar(x.texto, x.silencioso, x.em, (ok, definitivo) => {
      pendEnviando = false;
      if (ok || definitivo || Date.now() - x.em >= PEND_VALIDADE) { pendentesTg.shift(); GM_setValue('tgPendentes', pendentesTg); if (pendentesTg.length) setTimeout(reenviarPendentes, 1500); return; }
      pendTentativas++; pendProxima = Date.now() + Math.min(5 * 60e3, 30e3 * Math.pow(2, pendTentativas - 1));
    }, x.teclado);
  }
  setInterval(reenviarPendentes, 15e3);
  let ultimoArquivo = 0;
  function mandarArquivo(nome, texto) { // 1.2: o relatório da extra vai como documento para a conversa do bot
    if (!CONFIGURADO) return;
    const t = Date.now(); if (t - ultimoArquivo < 60e3) return; ultimoArquivo = t;
    try {
      const fd = new FormData();
      fd.append('chat_id', CHAT); fd.append('disable_notification', 'true');
      fd.append('document', new Blob([texto], { type: 'text/plain;charset=utf-8' }), String(nome || 'pokeidle-extra.txt').replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 80) || 'pokeidle-extra.txt');
      GM_xmlhttpRequest({ method: 'POST', url: 'https://api.telegram.org/bot' + TOKEN + '/sendDocument', data: fd, timeout: 120000,
        onload: (r) => { let ok = false; try { ok = JSON.parse(r.responseText).ok === true; } catch (e) {} if (!ok) mandar('⚠️ ' + (conta || 'conta extra') + ': não consegui mandar o relatório (status ' + r.status + '). Baixe pelo botão da etiqueta.', true); },
        onerror: () => mandar('⚠️ ' + (conta || 'conta extra') + ': não consegui mandar o relatório (falha de rede).', true),
        ontimeout: () => mandar('⚠️ ' + (conta || 'conta extra') + ': o envio do relatório demorou demais.', true) });
    } catch (e) { mandar('⚠️ ' + (conta || 'conta extra') + ': não consegui montar o relatório para o Telegram.', true); }
  }
  // GITHUB: os relatórios vão para um repositório PRIVADO dela, para o Claude ler direto (pedido dela em 18/11).
  // A chave de escrita fica só no Tampermonkey deste perfil (menu "Colar a chave do GitHub"); nunca vem no arquivo do script.
  const GH_REPO = 'beatrizfontenelle/relatorios', GH_RAMO = 'main', GH_AUTO_MS = 15 * 60e3;
  const ghChave = () => { try { return String(GM_getValue('ghChave', '') || ''); } catch (e) { return ''; } };
  function ghB64(texto) { // texto (UTF-8) em base64, aos pedaços: o arquivo da principal tem alguns MB
    const u = new TextEncoder().encode(texto), N = 0x2000 * 3; let out = '';
    for (let i = 0; i < u.length; i += N) out += btoa(String.fromCharCode.apply(null, u.subarray(i, i + N)));
    return out;
  }
  const ghUrl = (caminho) => 'https://api.github.com/repos/' + GH_REPO + '/contents/' + String(caminho).split('/').map(encodeURIComponent).join('/');
  function ghShaDe(caminho, cab, cb) { // a lista da pasta traz o sha de cada arquivo, mesmo dos grandes
    const i = caminho.lastIndexOf('/'), pasta = i > 0 ? caminho.slice(0, i) : '', nome = caminho.slice(i + 1);
    GM_xmlhttpRequest({ method: 'GET', url: ghUrl(pasta) + '?ref=' + GH_RAMO, headers: cab, timeout: 30000,
      onload: (r) => { let s = ''; try { const l = JSON.parse(r.responseText); if (Array.isArray(l)) { const x = l.find((y) => y && y.name === nome); s = x ? x.sha : ''; } } catch (e) {} cb(s); },
      onerror: () => cb(null), ontimeout: () => cb(null) });
  }
  // grava (cria ou substitui) um arquivo no repositório. fim(ok, motivo)
  let estadoOcupado = false, estadoFila = null;
  function estadoSubir(nick, texto) {
    if (estadoOcupado) { estadoFila = [nick, texto]; return; }
    estadoOcupado = true;
    ghSubir('estado/' + nick + '.json', texto, 'estado ' + nick, () => { estadoOcupado = false; if (estadoFila) { const f = estadoFila; estadoFila = null; estadoSubir(f[0], f[1]); } });
  }
  function ghSubir(caminho, texto, msg, fim) {
    fim = fim || (() => {});
    const chave = ghChave(); if (!chave) return fim(false, 'sem a chave do GitHub');
    let conteudo; try { conteudo = ghB64(texto); } catch (e) { return fim(false, 'não consegui preparar o arquivo'); }
    const cab = { Authorization: 'Bearer ' + chave, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' };
    const shas = (() => { try { return GM_getValue('ghShas', {}) || {}; } catch (e) { return {}; } })();
    const tentar = (sha, vez) => GM_xmlhttpRequest({ method: 'PUT', url: ghUrl(caminho), headers: cab, timeout: 240000,
      data: JSON.stringify(Object.assign({ message: msg, content: conteudo, branch: GH_RAMO }, sha ? { sha } : {})),
      onload: (r) => {
        if (r.status === 200 || r.status === 201) { try { shas[caminho] = JSON.parse(r.responseText).content.sha; GM_setValue('ghShas', shas); } catch (e) {} return fim(true, ''); }
        // 409 ou 422: o arquivo mudou ou já existe (ou outra conta gravou no mesmo instante): pega o sha atual e tenta de novo, até 3 vezes
        if ((r.status === 409 || r.status === 422) && vez < 3) return setTimeout(() => ghShaDe(caminho, cab, (s) => (s === null ? fim(false, 'o GitHub não respondeu') : tentar(s, vez + 1))), 2000 + Math.floor(Math.random() * 6000));
        fim(false, r.status === 401 ? 'a chave do GitHub não vale mais (401)' : r.status === 403 || r.status === 404 ? 'a chave não tem permissão de escrita no repositório (' + r.status + ')' : 'o GitHub respondeu ' + r.status);
      },
      onerror: () => fim(false, 'falha de rede com o GitHub'), ontimeout: () => fim(false, 'o GitHub demorou demais') });
    tentar(shas[caminho] || '', 0);
  }
  function ghMenuChave(pasta) {
    const txt = (window.prompt('Cole a chave do GitHub que escreve no repositório privado "relatorios" (começa com github_pat_). Fica guardada só neste Tampermonkey. Deixe vazio e confirme para desligar.') || '').trim();
    if (!txt) { if (ghChave() && window.confirm('Desligar o envio dos relatórios para o GitHub neste perfil?')) { GM_setValue('ghChave', ''); window.alert('Desligado.'); } return; }
    if (!/^(github_pat_[A-Za-z0-9_]{30,}|ghp_[A-Za-z0-9]{30,})$/.test(txt)) { window.alert('Isso não parece uma chave do GitHub (github_pat_...). Nada foi guardado.'); return; }
    GM_setValue('ghChave', txt);
    ghSubir('teste/' + pasta + '.txt', 'Teste de escrita em ' + new Date().toLocaleString('pt-BR') + '.\n', 'teste de escrita (' + pasta + ')', (ok, motivo) => window.alert(ok ? 'Chave guardada e testada: consegui gravar no repositório. Os relatórios desta conta passam a ir para lá.' : 'Guardei a chave, mas o teste de escrita falhou: ' + motivo + '.'));
  }
  let relPedido = ''; // quem pediu o último relatório: 'tudo' (comando da principal) ou 'auto' (a cada 3 h)
  function relatorioChegou(nome, texto, soGitHub) {
    const motivo = soGitHub ? 'auto' : relPedido; if (!soGitHub) relPedido = ''; // 1.8: o relatório depois de um comando só vai para o GitHub, em silêncio
    if (!ghChave()) return soGitHub ? undefined : mandarArquivo(nome, texto);
    const quem = String(conta || 'extra').replace(/[^A-Za-z0-9_.-]/g, '') || 'extra';
    ghSubir('extras/' + quem + '.txt', texto, quem + ' ' + new Date().toLocaleString('pt-BR').slice(0, 17), (ok, porque) => {
      if (ok) { GM_setValue('ghUltimo', Date.now()); return; }
      if (motivo !== 'auto') { mandar('⚠️ ' + quem + ': não consegui gravar no GitHub (' + porque + '). Vai pelo Telegram.', true); return mandarArquivo(nome, texto); }
      if (Date.now() - Number(GM_getValue('ghUltimo', 0)) > 3600e3 && Date.now() - Number(GM_getValue('ghFalhaAviso', 0)) > 12 * 3600e3) { GM_setValue('ghFalhaAviso', Date.now()); mandar('⚠️ ' + quem + ': o envio automático do relatório para o GitHub falhou: ' + porque + '.', true); }
    });
  }
  setInterval(() => { try {
    if (!ghChave() || !conta || conta.toLowerCase() === CONTA_PRINCIPAL || Date.now() - ultimoPulsoPagina > 2 * 60e3) return;
    if (Date.now() - Math.max(Number(GM_getValue('ghUltimo', 0)), Number(GM_getValue('ghTentou', 0))) < GH_AUTO_MS) return;
    GM_setValue('ghTentou', Date.now()); relPedido = 'auto'; paraPagina({ pokeidleExtraPedido: 'relatorioTexto' });
  } catch (e) {} }, 60e3);
  const paraPagina = (dado) => { try { window.postMessage(dado, location.origin); } catch (e) {} };
  const situacao = () => paraPagina({ pokeidleExtraPonte: { versao: VERSAO, leituras, falhas, status, erro, ultimoN } });
  // O quadro: os avisos da principal. Texto = (na mensagem fixada, uma linha de título e) {"v":1,"s":[sinais]}.
  function lerQuadroTexto(texto) {
    const i = String(texto || '').indexOf('{"v":');
    if (i < 0) return null;
    try { const j = JSON.parse(String(texto).slice(i)); return j && Array.isArray(j.s) ? j.s : null; } catch (e) { return null; }
  }
  function entregar(sinais) {
    const novos = sinais.filter((s) => s && typeof s.n === 'number').sort((a, b) => a.n - b.n);
    if (!novos.length) return;
    const maior = novos[novos.length - 1].n;
    if (maior < ultimoN - 20) ultimoN = -1; // o monitor recomeçou a contagem
    for (const s of novos) {
      if (s.n <= ultimoN) continue;
      ultimoN = s.n; GM_setValue('ultimoN', ultimoN);
      paraPagina({ pokeidleExtraSinal: s });
      if (s.k === 'relatorio' && typeof s.q === 'number' && Date.now() - s.q < 10 * 60e3) { relPedido = 'tudo'; paraPagina({ pokeidleExtraPedido: 'relatorioTexto' }); } // 1.2: "exportar tudo" da principal
      if (s.k === 'teste' && typeof s.q === 'number' && Date.now() - s.q < 5 * 60e3) mandar('✅ Ponte ok: ' + (conta || 'conta extra') + ' leu o teste em ' + (Math.round((Date.now() - s.q) / 100) / 10).toLocaleString('pt-BR') + ' s.', true);
    }
  }
  const minutos = (ms) => Math.max(1, Math.round(ms / 60e3));
  function leituraBoa(sinais) {
    const t = Date.now();
    if (avisouParada) mandar('✅ ' + (conta || 'conta extra') + ': voltei a receber os avisos da principal, depois de ' + minutos(t - semLerDesde) + ' min sem receber.', true);
    semLerDesde = 0; avisouParada = false;
    let maisNovo = 0; for (const s of sinais) if (s && typeof s.q === 'number' && s.q > maisNovo) maisNovo = s.q;
    if (!maisNovo) return;
    if (t - maisNovo >= PRINCIPAL_MUDA_MS) {
      if (avisouPrincipal || t - painelVistoEm < 5 * 60e3) return;
      painelVistoEm = t;
      painelDaPrincipal((em) => { if (avisouPrincipal || !principalMuda(Date.now(), maisNovo, em)) return; avisouPrincipal = true; mandar('🚨 A conta principal não publica nada há ' + minutos(Date.now() - Math.max(maisNovo, em)) + ' min, nem aviso nem painel (quem viu: ' + (conta || 'conta extra') + '). A aba dela pode estar travada ou fechada: sem ela, ninguém dá lance.', false); });
    } else avisouPrincipal = false;
  }
  /* 1.20 (18/12/2026, pedido dela de 17/12 21h15: "Não dá pra falar que teve um erro de conexão sem ter tido"): em 16/12 17h11 as três extras mandaram "A conta principal não publica nada" com a principal jogando e gravando o painel; só o pulso das 16h55 não tinha chegado ao arquivo dos avisos.
     Antes de avisar, a ponte confere um segundo sinal de vida: a hora do painel que a principal grava no mesmo repositório (no máximo a cada 30 min). Só avisa com os dois parados; painel que não deu para ler não vira aviso (confere de novo em 5 min). */
  const principalMuda = (t, sinalEm, painelEm) => t - sinalEm >= PRINCIPAL_MUDA_MS && painelEm > 0 && t - painelEm >= PRINCIPAL_MUDA_MS;
  function painelDaPrincipal(cb) {
    const chave = ghChave(); if (!chave) return cb(0);
    try {
      GM_xmlhttpRequest({ method: 'GET', url: ghUrl('principal/painel.json') + '?ref=' + GH_RAMO, timeout: 8000, nocache: true,
        headers: { Authorization: 'Bearer ' + chave, Accept: 'application/vnd.github.raw+json', 'X-GitHub-Api-Version': '2022-11-28' },
        onload: (r) => { let em = 0; try { if (r.status === 200) em = Number(JSON.parse(r.responseText).em) || 0; } catch (e) {} cb(em); },
        onerror: () => cb(0), ontimeout: () => cb(0), onabort: () => cb(0) });
    } catch (e) { cb(0); }
  }
  /* 1.14 (30/11): os avisos da principal chegam por dois caminhos dentro da mesma leitura. Primeiro o arquivo que ela grava no repositório privado dos relatórios; se ele falhar, a mensagem fixada do Telegram. Em 30/11 o Telegram parou de devolver a mensagem fixada (fixada do lado dela, ausente na resposta ao bot) e as três extras ficaram mais de duas horas sem aviso. */
  const QUADRO_GH = 'quadro/sinais.json';
  function semLeitura(motivo) {
    const t = Date.now();
    if (!semLerDesde) semLerDesde = t;
    if (avisouParada || t - semLerDesde < PARADA_AVISA_MS) return;
    avisouParada = true;
    mandar('🚨 ' + (conta || 'conta extra') + ': sem receber os avisos da principal há ' + minutos(t - semLerDesde) + ' min. Sorteios e comandos não chegam nesta conta. Motivo: ' + motivo + '.', false);
  }
  function lerArquivo(meu, cb) {
    const chave = ghChave();
    if (!chave) return cb(null, 0, 'falta a chave do GitHub neste perfil');
    try {
      GM_xmlhttpRequest({
        method: 'GET', url: ghUrl(QUADRO_GH) + '?ref=' + GH_RAMO, timeout: 8000, nocache: true,
        headers: Object.assign({ Authorization: 'Bearer ' + chave, Accept: 'application/vnd.github.raw+json', 'X-GitHub-Api-Version': '2022-11-28' }, ghQuadro.etag && ghQuadro.sinais ? { 'If-None-Match': ghQuadro.etag } : {}),
        onload: (r) => {
          if (meu !== pedidoN) return;
          if (r.status === 304 && ghQuadro.sinais) return cb(ghQuadro.sinais, 304, '');
          if (r.status !== 200) return cb(null, r.status, r.status === 404 ? 'a principal ainda não gravou o arquivo dos avisos' : r.status === 401 ? 'a chave do GitHub não vale mais' : 'o GitHub respondeu ' + r.status);
          const sinais = lerQuadroTexto(r.responseText);
          if (!sinais) return cb(null, 200, 'o arquivo dos avisos veio ilegível');
          const m = String(r.responseHeaders || '').match(/^etag:[ \t]*(.+)$/im);
          ghQuadro = { etag: m ? m[1].trim() : '', sinais };
          cb(sinais, 200, '');
        },
        onerror: () => cb(null, 0, 'o GitHub não respondeu'), ontimeout: () => cb(null, 0, 'o GitHub demorou'), onabort: () => cb(null, 0, 'pedido ao GitHub interrompido'),
      });
    } catch (e) { cb(null, 0, 'não consegui fazer o pedido ao GitHub'); }
  }
  function lerFixada(meu, cb) {
    try {
      GM_xmlhttpRequest({
        method: 'POST', url: 'https://api.telegram.org/bot' + TOKEN + '/getChat', timeout: 12000,
        headers: { 'Content-Type': 'application/json' }, data: JSON.stringify({ chat_id: CHAT }),
        onload: (r) => {
          if (meu !== pedidoN) return;
          let j = null; try { j = JSON.parse(r.responseText); } catch (e) {}
          if (r.status !== 200 || !j || !j.ok) return cb(null, r.status, 'o Telegram recusou a leitura');
          const fix = j.result && j.result.pinned_message, sinais = fix ? lerQuadroTexto(fix.text) : null;
          if (!fix) return cb(null, 200, 'o Telegram não devolveu a mensagem fixada');
          if (!sinais) return cb(null, 200, 'a mensagem fixada não é o quadro');
          cb(sinais, 200, '');
        },
        onerror: () => cb(null, 0, 'sem resposta do Telegram'), ontimeout: () => cb(null, 0, 'o Telegram demorou'), onabort: () => cb(null, 0, 'pedido ao Telegram interrompido'),
      });
    } catch (e) { cb(null, 0, 'não consegui fazer o pedido ao Telegram'); }
  }
  function lerQuadro() {
    const t = Date.now();
    if (!CONFIGURADO) return;
    if (ocupado && t - ultimaLeitura >= LEITURA_PRESA_MS) { ocupado = false; pedidoN++; leituras++; falhas++; status = 0; erro = 'pedido sem resposta do Tampermonkey (soltei depois de 25 s)'; semLeitura(erro); situacao(); }
    if (ocupado || t - ultimaLeitura < LER_A_CADA_MS || !conta || conta.toLowerCase() === CONTA_PRINCIPAL) return;
    ocupado = true; ultimaLeitura = t;
    const meu = ++pedidoN;
    const fim = (ok, st, er) => { if (meu !== pedidoN) return; ocupado = false; leituras++; status = st; erro = er || ''; if (!ok) { falhas++; semLeitura(erro); } situacao(); };
    const boa = (sinais, st, como) => { try { entregar(sinais); } catch (e) {} try { leituraBoa(sinais); } catch (e) {} fim(true, st, como); };
    lerArquivo(meu, (sinais, stG, erG) => {
      if (sinais) return boa(sinais, stG, 'pelo arquivo do GitHub');
      lerFixada(meu, (fixada, stT, erT) => (fixada ? boa(fixada, stT, 'pela mensagem fixada; ' + erG) : fim(false, stT || stG, erG + '; ' + erT)));
    });
  }
  window.addEventListener('message', (e) => {
    const d = e && e.data; if (!d) return;
    if (e.origin !== location.origin) return; /* 1.19 (7/12, H1 da auditoria): só vale mensagem da própria página do jogo; o pulso e o aviso não conferiam a origem */
    if (d.pokeidleExtraPulso) { ultimoPulsoPagina = Date.now(); if (d.pokeidleExtraPulso.conta) conta = String(d.pokeidleExtraPulso.conta); if (d.pokeidleExtraPulso.versao) versaoExtra = String(d.pokeidleExtraPulso.versao); lerQuadro(); return; }
    /* 1.17 (1/12): o estado pequeno da conta vai para estado/NICK.json; a principal lê esse arquivo a cada 15 s. Um envio por vez; se chegar outro no meio, só o mais novo é mandado depois. */
    const es = d.pokeidleExtraEstado;
    if (es) { if (e.origin === location.origin && typeof es.texto === 'string' && es.texto.length < 30000 && /^[A-Za-z0-9_]{2,30}$/.test(String(es.conta || '')) && String(es.conta).toLowerCase() !== CONTA_PRINCIPAL) estadoSubir(String(es.conta), es.texto); return; }
    const rel = d.pokeidleExtraRelatorio; // 1.2
    if (rel) { if (e.origin === location.origin && typeof rel.texto === 'string' && rel.texto.length < 5e6 && String(rel.conta || '').toLowerCase() !== CONTA_PRINCIPAL) { if (rel.conta && !conta) conta = String(rel.conta); relatorioChegou(rel.nome, rel.texto, !!rel.soGitHub); } return; }
    const a = d.pokeidleExtraAviso;
    if (!a || typeof a.texto !== 'string' || !a.texto || a.texto.length > 1500) return;
    if (String(a.conta || '').toLowerCase() === CONTA_PRINCIPAL) return; // a principal tem o monitor
    const chave = a.texto + '|' + Math.floor((a.quando || Date.now()) / 60000);
    if (vistos.has(chave)) return; vistos.add(chave); if (vistos.size > 500) vistos.clear();
    /* 1.15 (30/11): a mensagem da extra pode trazer um botão com um comando pronto de anunciar (shiny comprado para revenda); só passa nesse formato exato */
    const bt = Array.isArray(a.botoes) && a.botoes.length === 1 && Array.isArray(a.botoes[0]) && a.botoes[0].length === 1 ? a.botoes[0][0] : null;
    const teclado = bt && typeof bt.text === 'string' && bt.text.length <= 40 && /^cmd:[a-z0-9]+ anunciar #\d+ \d+$/.test(String(bt.callback_data || '')) && String(bt.callback_data).length <= 64 ? [[{ text: bt.text, callback_data: bt.callback_data }]] : null;
    mandar(a.texto, false, undefined, undefined, teclado);
  });
  /* 1.16 (30/11, pedido dela: versão nova tem de entrar sem ela ir ao computador): a cada 15 minutos lê a versão publicada da extra e da ponte (versoes.json do repositório dos scripts); se uma delas for mais nova que a que está rodando, recarrega a página do jogo, no máximo uma vez por hora e 12 vezes por versão. O Tampermonkey instala a versão nova no intervalo configurado nele; a recarga só faz a página passar a rodá-la. */
  const VERSOES_URL = 'https://api.github.com/repos/beatrizfontenelle/testes/contents/versoes.json?ref=scripts';
  let versaoExtra = '';
  const versaoMaior = (a, b) => { const x = String(a || '').split('.').map(Number), y = String(b || '').split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; } return false; };
  function versaoConferir() {
    if (!conta || conta.toLowerCase() === CONTA_PRINCIPAL || Date.now() - ultimoPulsoPagina > 2 * 60e3) return;
    try {
      GM_xmlhttpRequest({ method: 'GET', url: VERSOES_URL, timeout: 20000, nocache: true, headers: { Accept: 'application/vnd.github.raw+json', 'X-GitHub-Api-Version': '2022-11-28' },
        onload: (r) => {
          let j = null; try { j = JSON.parse(r.responseText); } catch (e) {}
          const ok = (v) => /^\d+(\.\d+)+$/.test(String(v || ''));
          if (r.status !== 200 || !j || !ok(j.ponte) || !ok(j.extra)) return;
          if (!versaoMaior(j.ponte, VERSAO) && !(versaoExtra && versaoMaior(j.extra, versaoExtra))) return;
          const alvo = j.extra + '+' + j.ponte, t = GM_getValue('versaoTentativas', null), n = t && t.v === alvo ? t.n : 0;
          if (n >= 12 || Date.now() - Number(GM_getValue('recarregouEm', 0)) < 60 * 60e3) return;
          GM_setValue('versaoTentativas', { v: alvo, n: n + 1 }); GM_setValue('recarregouEm', Date.now());
          setTimeout(() => { try { location.reload(); } catch (e) {} }, 4000);
        } });
    } catch (e) {}
  }
  setTimeout(versaoConferir, 6 * 60e3); setInterval(versaoConferir, 15 * 60e3);
  /* 1.18 (1/12, pedido dela para a viagem): se a página da conta extra está aberta mas o jogo não dá pulso há 6 minutos (aba travada, tela em branco, conexão do jogo que não voltou), confere se o site do jogo responde e, respondendo, recarrega a página. Não recarrega sem internet nem com o aviso de sessão tomada na tela. No máximo uma recarga a cada 15 minutos e 3 em 2 horas. O aviso a ela é o da principal ("NICK parou de dar sinal"), que sai aos 7 minutos. */
  const cargaEm = Date.now();
  function socorroDaAba() {
    try {
      const t = Date.now(), parada = t - Math.max(ultimoPulsoPagina, cargaEm);
      if (parada < 6 * 60e3 || t - Number(GM_getValue('recarregouEm', 0)) < 15 * 60e3) return;
      const st = document.querySelector('#sessao-tomada'); if (st && st.offsetParent !== null) return;
      let so = GM_getValue('socorroAba', null); if (!so || t - so.t > 2 * 3600e3) so = { n: 0, t: 0 };
      if (so.n >= 3 || typeof fetch !== 'function') return;
      fetch(location.origin + '/?socorro=' + t, { method: 'HEAD', cache: 'no-store' }).then((r) => {
        if (!r || !(r.status >= 200 && r.status < 400)) return;
        GM_setValue('socorroAba', { n: so.n + 1, t: Date.now() }); GM_setValue('recarregouEm', Date.now());
        location.reload();
      }).catch(() => {});
    } catch (e) {}
  }
  setInterval(socorroDaAba, 60e3);
  setInterval(lerQuadro, 15000); // reserva, para quando a página não manda pulso
  // 1.3: vigia de fora (opcional). Enquanto o jogo desta conta manda mensagem, um sinal de vida a cada 5 minutos para o link colado no menu.
  // Se o PC, a internet, o Chrome ou a aba pararem, o sinal para e o serviço avisa no Telegram.
  setInterval(() => {
    try {
      const u = String(GM_getValue('vigiaUrl', '') || '');
      if (!u || !conta || conta.toLowerCase() === CONTA_PRINCIPAL || Date.now() - ultimoPulsoPagina > 2 * 60e3) return;
      GM_xmlhttpRequest({ method: 'GET', url: u, timeout: 20000 });
    } catch (e) {}
  }, 5 * 60e3);
  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('Colar a chave do GitHub (relatórios)', () => ghMenuChave(String(conta || 'extra').replace(/[^A-Za-z0-9_.-]/g, '') || 'extra')); // 1.5
    GM_registerMenuCommand('Colar o token e o chat do Telegram', () => { // 1.3
      const txt = window.prompt('Cole a linha do script antigo que tem o TOKEN e o CHAT (a linha inteira serve). Ficam guardados só neste Tampermonkey.') || '';
      const tk = txt.match(/\d{6,}:[A-Za-z0-9_-]{30,}/), resto = tk ? txt.replace(tk[0], ' ') : txt, ch = resto.match(/-?\d{5,}/);
      if (!tk || !ch) { if (txt.trim()) window.alert('Não achei o token e o chat nesse texto. Nada foi guardado.'); return; }
      GM_setValue('tgToken', tk[0]); GM_setValue('tgChat', ch[0]);
      window.alert('Guardado. Recarregue a página do jogo (F5) para a ponte voltar a funcionar.');
    });
    GM_registerMenuCommand('Colar o link do vigia (sinal de vida)', () => { // 1.3
      const bruto = window.prompt('Cole o link de ping desta conta no Healthchecks (começa com https://hc-ping.com/). Deixe vazio e confirme para desligar.', String(GM_getValue('vigiaUrl', '') || ''));
      if (bruto === null) return; // cancelou: não muda nada
      const txt = bruto.trim();
      if (txt && !/^https:\/\/hc-ping\.com\/[A-Za-z0-9\/_-]+$/.test(txt)) { window.alert('Isso não parece um link do Healthchecks (https://hc-ping.com/...). Nada foi mudado.'); return; }
      GM_setValue('vigiaUrl', txt);
      window.alert(txt ? 'Vigia ligado: mando um sinal de vida a cada 5 minutos enquanto o jogo desta conta estiver respondendo.' : 'Vigia desligado.');
    });
  }
  if (!CONFIGURADO) { erro = 'falta colar o token e o chat do Telegram (menu do Tampermonkey)'; console.warn('[ponte das extras] falta o token ou o chat do Telegram: use o menu do Tampermonkey'); situacao(); }
  if (typeof module !== 'undefined' && module.exports) module.exports = { lerQuadroTexto, versaoConferir, socorroDaAba, principalMuda };
})();
