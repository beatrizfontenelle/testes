'use strict';
/* Carrega um script do Tampermonkey fora do navegador, com o jogo, o Tampermonkey e o relógio simulados, e devolve as funções que o script exporta para teste. */
const fs = require('fs'), vm = require('vm'), path = require('path');

function carregar(arquivo, opc) {
  opc = opc || {};
  const guardado = new Map(Object.entries(opc.guardado || {})), tela = Object.assign({}, opc.tela || {}), pedidos = [], menus = [];
  const elemento = (texto) => ({ textContent: String(texto), getAttribute: () => '', querySelectorAll: () => [], querySelector: () => null, style: {}, classList: { contains: () => false }, offsetParent: {}, getClientRects: () => [1] });
  const mudo = () => new Proxy(function () {}, { get: (alvo, k) => (k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : mudo()), apply: () => mudo(), construct: () => mudo() });
  const documento = {
    querySelector: (s) => (Object.prototype.hasOwnProperty.call(tela, s) ? elemento(tela[s]) : null), querySelectorAll: () => [], getElementById: () => null,
    addEventListener: () => {}, removeEventListener: () => {}, createElement: () => mudo(), body: mudo(), documentElement: mudo(), head: mudo(), title: 'PokeIdle', hidden: false, visibilityState: 'visible', readyState: 'complete',
  };
  const modulo = { exports: {} };
  const janela = {
    document: documento, console: { log: () => {}, warn: () => {}, error: () => {}, info: () => {} }, module: modulo,
    GM_getValue: (k, padrao) => (guardado.has(k) ? JSON.parse(JSON.stringify(guardado.get(k))) : padrao),
    GM_setValue: (k, v) => { guardado.set(k, v === undefined ? undefined : JSON.parse(JSON.stringify(v))); },
    GM_xmlhttpRequest: (o) => { pedidos.push(o); }, GM_registerMenuCommand: (nome) => { menus.push(nome); }, GM_notification: () => {},
    setTimeout: () => 0, setInterval: () => 0, clearTimeout: () => {}, clearInterval: () => {}, requestAnimationFrame: () => 0,
    addEventListener: () => {}, removeEventListener: () => {}, postMessage: () => {}, dispatchEvent: () => true,
    location: { href: 'https://pokeidle.io/app', origin: 'https://pokeidle.io', pathname: '/app', search: '', hash: '', reload: () => {} },
    navigator: { userAgent: 'teste', onLine: true }, localStorage: mudo(), sessionStorage: mudo(), performance: { now: () => Date.now() },
    AudioContext: undefined, webkitAudioContext: undefined, WebSocket: mudo(), MutationObserver: mudo(), Notification: mudo(), fetch: () => new Promise(() => {}),
    alert: () => {}, confirm: () => false, prompt: () => null, EventTarget, Event, URL, TextDecoder, TextEncoder, atob: (s) => Buffer.from(s, 'base64').toString('binary'), btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
  };
  janela.window = janela; janela.self = janela; janela.globalThis = janela; janela.unsafeWindow = janela; janela.top = janela;
  if (typeof opc.antes === 'function') opc.antes(janela);
  vm.createContext(janela);
  vm.runInContext(fs.readFileSync(arquivo, 'utf8'), janela, { filename: path.basename(arquivo) });
  return { T: modulo.exports, guardado, tela, pedidos, menus, janela };
}
module.exports = { carregar };
