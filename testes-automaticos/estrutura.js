'use strict';
/* Conferências sobre o texto dos scripts: o que o protocolo de engenharia (CLAUDE.md) manda olhar antes de cada commit. */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const RAIZ = path.join(__dirname, '..');
const SCRIPTS = ['pokeidle-monitor.user.js', 'pokeidle-extra.user.js', 'pokeidle-extra-ponte.user.js', 'pokeidle-lives.user.js', 'pokeidle-vigia.user.js'];
const ler = (f) => fs.readFileSync(path.join(RAIZ, f), 'utf8');
const publicado = (f) => { try { return cp.execFileSync('git', ['show', 'origin/scripts:' + f], { cwd: RAIZ, encoding: 'utf8', maxBuffer: 64e6, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return null; } };
const campo = (txt, nome) => { const m = txt.match(new RegExp('^// @' + nome + '\\s+(.+)$', 'm')); return m ? m[1].trim() : ''; };
const contar = (txt, pedaco) => txt.split(pedaco).length - 1;
const portas = JSON.parse(fs.readFileSync(path.join(__dirname, 'portas.json'), 'utf8'));

const casos = [];
const caso = (nome, fn) => casos.push({ nome, fn });

caso('sintaxe: os quatro scripts passam no node --check', () => {
  for (const f of SCRIPTS) cp.execFileSync(process.execPath, ['--check', path.join(RAIZ, f)], { stdio: ['ignore', 'pipe', 'pipe'] });
});
caso('código morto: nenhuma função ou variável sem uso, nenhum trecho inalcançável, nenhum nome declarado duas vezes, nenhum nome usado sem existir', () => {
  const bin = path.join(__dirname, 'node_modules', '.bin', 'eslint');
  if (!fs.existsSync(bin)) throw new Error('falta instalar o analisador: rode "npm install" dentro de testes-automaticos');
  const r = cp.spawnSync(bin, ['--no-eslintrc', '-c', path.join(__dirname, 'analisador.json'), '-f', 'unix'].concat(SCRIPTS.map((f) => path.join(RAIZ, f))), { encoding: 'utf8', maxBuffer: 64e6 });
  if (r.status !== 0) throw new Error('\n' + String(r.stdout || r.stderr).split(RAIZ + path.sep).join('').trim());
});
caso('portas de compra do monitor: as vias de lance são exatamente as da fotografia (porta nova só com o ok dela)', () => {
  const t = ler('pokeidle-monitor.user.js'), vias = new Set();
  const re = /agendarLance\(\s*[A-Za-z0-9_.]+\s*,\s*('([^']*)'|[A-Za-z0-9_.]+)/g; let m;
  while ((m = re.exec(t))) { if (m[2] === undefined) { if (m[1] !== 'via') throw new Error('lance com via que não é texto fixo: ' + m[1]); continue; } vias.add(m[2]); }
  const tem = Array.from(vias).sort(), quer = portas.monitor.viasDeLance.slice().sort();
  if (JSON.stringify(tem) !== JSON.stringify(quer)) throw new Error('vias no código: ' + JSON.stringify(tem) + '\n       vias na fotografia: ' + JSON.stringify(quer));
});
caso('portas de compra: os pedidos de compra ao jogo estão nos mesmos lugares da fotografia', () => {
  for (const [arq, chave] of [['pokeidle-monitor.user.js', 'monitor'], ['pokeidle-extra.user.js', 'extra']]) {
    const t = ler(arq);
    for (const [tipo, n] of Object.entries(portas[chave].pedidosDeCompraAoJogo)) { const tem = contar(t, "t: '" + tipo + "'"); if (tem !== n) throw new Error(arq + ': "' + tipo + '" aparece ' + tem + ' vez(es), a fotografia diz ' + n); }
    const outros = (t.match(/t: '[A-Za-z.]*(?:compr|buy|lance)[A-Za-z.]*'/gi) || []).filter((x) => !Object.keys(portas[chave].pedidosDeCompraAoJogo).some((k) => x === "t: '" + k + "'") && !/historicoCompras/.test(x));
    if (outros.length) throw new Error(arq + ': pedido de compra fora da fotografia: ' + Array.from(new Set(outros)).join(', '));
  }
});
caso('trava única: a função central de lance tem as quatro exceções e só elas (a quarta, item em erro de preço, é de 5/12, decisão dela)', () => {
  const t = ler('pokeidle-monitor.user.js');
  if (contar(t, '/^(shiny caro|vigia manual$|reforço do Coach$|item em erro de preço$)/.test(String(via') !== 1) throw new Error('as exceções da trava única mudaram');
  if (contar(t, 'const TETO_UNICO = 0.5;') !== 1) throw new Error('o teto único não é mais metade do saldo');
});
caso('segredos: nenhum token, chave ou link de vigia dentro do repositório', () => {
  const padroes = [/\b\d{8,10}:[A-Za-z0-9_-]{35}\b/, /\bghp_[A-Za-z0-9]{30,}\b/, /\bgithub_pat_[A-Za-z0-9_]{30,}\b/, /\bsk-ant-[A-Za-z0-9_-]{20,}\b/, /hc-ping\.com\/[0-9a-f]{8}-[0-9a-f]{4}-/];
  const arquivos = cp.execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: RAIZ, encoding: 'utf8' }).split('\n').filter((f) => f && !/node_modules/.test(f) && fs.existsSync(path.join(RAIZ, f)) && fs.statSync(path.join(RAIZ, f)).size < 30e6);
  for (const f of arquivos) { const t = ler(f); for (const p of padroes) if (p.test(t)) throw new Error(f + ' tem algo com cara de segredo (' + p + ')'); }
});
caso('cabeçalho: @name, @namespace, @updateURL e @downloadURL iguais aos publicados', () => {
  for (const f of SCRIPTS) { const pub = publicado(f); if (pub === null) continue; const t = ler(f);
    for (const c of ['name', 'namespace', 'updateURL', 'downloadURL']) if (campo(t, c) !== campo(pub, c)) throw new Error(f + ': @' + c + ' mudou'); }
});
caso('versão: script que mudou tem @version nova, e a versão de dentro bate com a do cabeçalho', () => {
  for (const f of SCRIPTS) { const pub = publicado(f), t = ler(f);
    if (pub !== null && pub !== t && campo(t, 'version') === campo(pub, 'version')) throw new Error(f + ' mudou e a @version continua ' + campo(t, 'version'));
    const dentro = t.match(/const VERSAO = '([^']+)'/); if (dentro && dentro[1] !== campo(t, 'version')) throw new Error(f + ': VERSAO ' + dentro[1] + ' diferente da @version ' + campo(t, 'version')); }
});
caso('versoes.json: as versões publicadas para a recarga automática são as do cabeçalho de cada script', () => {
  const v = JSON.parse(ler('versoes.json')), de = { monitor: 'pokeidle-monitor.user.js', extra: 'pokeidle-extra.user.js', ponte: 'pokeidle-extra-ponte.user.js', lives: 'pokeidle-lives.user.js', vigia: 'pokeidle-vigia.user.js' };
  for (const k of Object.keys(de)) if (v[k] !== campo(ler(de[k]), 'version')) throw new Error('versoes.json diz ' + k + ' ' + v[k] + ' e o cabeçalho diz ' + campo(ler(de[k]), 'version'));
});
caso('comentários: nenhum comentário novo de linha única com // (o motivo de cada regra mora no protocolo e no commit)', () => {
  const linhas = (t) => t.split('\n').filter((l) => /^\s*\/\/(?! [@=])/.test(l) || /[;{})]\s*\/\/ /.test(l)).length;
  for (const f of SCRIPTS) { const pub = publicado(f); if (pub === null) continue; const a = linhas(pub), b = linhas(ler(f)); if (b > a) throw new Error(f + ': ' + (b - a) + ' comentário(s) novo(s) com //'); }
});

caso('mapa do código: MAPA-DO-CODIGO.md está em dia e cada decisão de decisoes.json tem a sua função uma única vez (se falhar: node testes-automaticos/mapa.js)', () => {
  const mapa = require('./mapa.js'), f = mapa.faltas();
  if (f.length) throw new Error(f.join('; '));
  if (!fs.existsSync(mapa.ARQUIVO) || fs.readFileSync(mapa.ARQUIVO, 'utf8') !== mapa.gerar()) throw new Error('o mapa está velho: rode "node testes-automaticos/mapa.js" e inclua o MAPA-DO-CODIGO.md no commit');
});

module.exports = { casos };
