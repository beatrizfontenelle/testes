/* Motor de hunt: abates por hora de um pokemon numa hunt, pelas fórmulas do jogo. */
export const BANDAS_Q = [[0.8, 0.9, 5], [0.9, 1.0, 5], [1.0, 1.1, 34.03846], [1.1, 1.2, 20], [1.2, 1.3, 10], [1.3, 1.4, 10], [1.4, 1.5, 10], [1.5, 1.6, 5], [1.6, 1.7, 0.5], [1.7, 1.8, 0.46154]];
const EXPO = { hp: 0.95, atk: 0.8, def: 0.8, spAtk: 0.8, spDef: 0.8, speed: 0.95 };
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function sorteiaQ(r) { const tot = BANDAS_Q.reduce((s, b) => s + b[2], 0); let x = r() * tot; for (const b of BANDAS_Q) { if (x < b[2]) return b[0] + r() * (b[1] - b[0]); x -= b[2]; } return 1.05; }
export function efet(tab, atq, d1, d2) { const um = (d) => (d && tab[atq] && tab[atq][d] !== undefined ? tab[atq][d] : 1); return um(d1) * um(d2); }
export function cdComSpeed(cd, speedBase, ivSpeed) { const s = Math.max(0, speedBase || 0); const pot = Math.min(7, s <= 120 ? s / 20 : 6 + (s - 120) / 40); return Math.round(cd * (1 - pot * (Math.min(32, Math.max(1, ivSpeed || 1)) / 32) / 100)); }
/* pk: {level, stats:{atk,spAtk}, tipos:[], speedBase, ivSpeed, golpes:[{name,type,category,power,cooldownMs}]}
   hunt: {nivel, especies:[{pontos, base:{hp,atk,def,spAtk,spDef,speed}, tipos:[t1,t2]}]}
   cfg: {tabela, ampliacao, multHp, diaTipo, stab, k, cdGolpe, fixo, n, seed, alvos} */
export function abatesPorHora(pk, hunt, cfg) {
  const c = Object.assign({ ampliacao: 1.5, multHp: 5, diaTipo: null, stab: 1.5, k: 1, cdGolpe: 900, fixo: 3390, n: 4000, seed: 7, alvos: 1 }, cfg);
  const r = rng(c.seed), tot = hunt.especies.reduce((s, e) => s + e.pontos, 0) || 1;
  const golpes = pk.golpes.map((g) => ({ g, cd: cdComSpeed(g.cooldownMs, pk.speedBase, pk.ivSpeed), livre: 0 }));
  const doDia = c.diaTipo && pk.tipos.includes(c.diaTipo) ? 2 : 1;
  let t = 0, hits = 0, mortos = 0;
  const base = (2 * pk.level / 5 + 2) / 50;
  for (let i = 0; i < c.n; i++) {
    let x = r() * tot, esp = hunt.especies[0];
    for (const e of hunt.especies) { if (x < e.pontos) { esp = e; break; } x -= e.pontos; }
    const q = sorteiaQ(r), st = (k) => (esp.base[k] + 2 * (1 + Math.floor(r() * 32))) * (hunt.nivel / 100) * Math.pow(q, EXPO[k]);
    let hp = st('hp') * 12 * c.multHp; const def = st('def'), spDef = st('spDef');
    const alvoDia = c.diaTipo && esp.tipos.includes(c.diaTipo) ? 0.25 : 1;
    let primeiro = true;
    while (hp > 0) {
      if (!primeiro) t += c.cdGolpe;
      let melhor = null, dm = -1;
      for (const s of golpes) {
        if (s.livre > t) continue;
        const v = efet(c.tabela, s.g.type, esp.tipos[0], esp.tipos[1]);
        const ef = v > 1 ? 1 + (v - 1) * c.ampliacao : v;
        const d = (base * s.g.power * (s.g.category === 'SPECIAL' ? pk.stats.spAtk / spDef : pk.stats.atk / def) + 2) * (pk.tipos.includes(s.g.type) ? c.stab : 1) * ef * doDia * alvoDia * c.k;
        if (d > dm) { dm = d; melhor = s; }
      }
      if (!melhor) { let prox = Infinity; for (const s of golpes) prox = Math.min(prox, s.livre); t = prox; continue; }
      melhor.livre = t + melhor.cd; hp -= dm; hits++; primeiro = false;
    }
    mortos++; t += c.fixo;
  }
  return { kph: 3600e3 * mortos / t, golpesPorAbate: hits / mortos };
}
