// Balanço (F10): mede a curva de dificuldade com os números reais do jogo.
//
// Carrega o jogo pelo mesmo harness do teste de fumaça, entra em cada mapa da
// campanha na ordem da história e soma a experiência dos inimigos que nascem
// ali. Em cada chefe, monta um Jorge do nível esperado, com o equipamento
// típico daquele trecho, e calcula com as fórmulas do próprio Player:
//   - tempo para vencer o chefe (combo leve, metade do tempo batendo);
//   - quantos golpes do chefe Jorge aguenta.
// Faz o mesmo para os andares do Poço. Sai com código 1 se algum ponto ficar
// fora das faixas abaixo.
//
// Uso: CANVAS_MODULE_DIR=~/canvas-harness node tests/balanco.mjs

import { boot, step } from './harness.mjs';

const w = await boot();
step(5);
const W = w.world;
const PC = await import('../src/poco.js');

// faixas aceitas (segundos e golpes). Fora disso, algo está fácil ou injusto.
const TTK = { min: 10, max: 110 };
const AGUENTA = { min: 5, max: 45 };

// a campanha na ordem da história, com o equipamento típico de cada trecho.
// O equipamento segue os sorteios (Comum, Abençoado, Consagrado) e os prêmios
// que o caminho principal entrega. A lança (golpe pesado) e a Ascalon ficam
// de fora: a conta usa só o combo leve da espada.
const COMUM = { arma: 2, escudo: 1, armadura: 15, medalha: 25 };
const ABENC = { arma: 4, escudo: 2, armadura: 30, medalha: 50 };
const CONSAG = { arma: 7, escudo: 4, armadura: 50, medalha: 100 };
const CAMPANHA = [
  ['capadocia', COMUM], ['pantano', COMUM], ['catacumbas', COMUM], ['silena_porao', COMUM], ['covil', COMUM],
  ['sebaste', ABENC], ['estrada_sebaste', ABENC], ['galeria_ira', ABENC], ['fossa_ira', ABENC],
  ['porto_luzia', ABENC], ['estrada_porto', ABENC], ['galeria_inveja', ABENC], ['fossa_inveja', ABENC],
  ['ermo_antao', ABENC], ['galeria_gula', ABENC], ['fossa_gula', ABENC],
  ['tesouro', ABENC], ['estrada_tesouro', ABENC], ['galeria_avareza', CONSAG], ['fossa_avareza', CONSAG],
  ['jardim_ines', CONSAG], ['galeria_luxuria', CONSAG], ['fossa_luxuria', CONSAG],
  ['nursia', CONSAG], ['estrada_nursia', CONSAG], ['galeria_preguica', CONSAG], ['fossa_preguica', CONSAG],
  ['libano_caverna', CONSAG],
  ['portas_abismo', CONSAG], ['garganta', CONSAG],
];

let p = W.player;
function jorge(nivel, eq) {
  p = W.player;
  p.level = nivel;
  p.equip = {};
  for (const [slot, value] of Object.entries(eq)) p.equip[slot] = { kind: 'equip', slot, rarity: 1, name: 'teste', value };
  p.furyTime = 0;
  p.shieldT = 0;
  p.refreshStats();
  // combo leve: 10, 10, 16 em 0,74 s, mais o bônus de ataque em cada golpe
  const dps = (36 + 3 * p.attackBonus) / 0.74 * 0.5;
  return { dps, vida: p.hpMax, def: p.defense };
}

function nivelPara(xp) {
  let nivel = 1, prox = 40, resto = xp;
  while (resto >= prox) { resto -= prox; prox = Math.round(prox * 1.35); nivel++; }
  return nivel;
}

let falhas = 0;
const linha = (s) => console.log(s);
function confere(nome, ttk, aguenta) {
  const foraT = ttk < TTK.min || ttk > TTK.max;
  const foraA = aguenta < AGUENTA.min || aguenta > AGUENTA.max;
  if (foraT || foraA) { falhas++; return ' <- FORA DA FAIXA'; }
  return '';
}

linha('# Campanha (nível esperado, tempo para vencer, golpes que Jorge aguenta)');
let xp = 0;
const chefes = [];
for (const [id, eq] of CAMPANHA) {
  w.closeOverlays?.();
  w.enterMap(id, 2, 2);
  step(1);
  const es = W.enemies.filter((e) => !e.isDummy);
  const chefe = es.find((e) => e.isBoss);
  // a experiência do mapa entra antes do chefe; a do chefe, depois
  for (const e of es) if (e !== chefe) xp += e.xpValue || 0;
  if (chefe) {
    const nivel = nivelPara(xp);
    const j = jorge(nivel, eq);
    // o áugure se rende com 30% da vida
    const ttk = (chefe.constructor.name === 'Augure' ? 0.7 : 1) * chefe.hpMax / j.dps;
    const golpe = Math.max(1, (chefe.dmg || 10) - j.def);
    // o áugure não luta corpo a corpo: conjura e chama ajudantes
    const aguenta = chefe.dmg ? j.vida / golpe : AGUENTA.min;
    chefes.push({ id, hp: chefe.hpMax, ttk });
    linha(`  ${id.padEnd(16)} ${chefe.constructor.name.padEnd(18)} nv ${String(nivel).padStart(2)}  ${ttk.toFixed(0).padStart(3)} s  ${aguenta.toFixed(1).padStart(5)} golpes ${confere(id, ttk, aguenta)}`);
    xp += chefe.xpValue || 0;
  }
}
linha(`  nível ao fim da campanha: ${nivelPara(xp)}`);

// a curva não pode despencar: cada chefe do caminho principal dura pelo menos
// metade do anterior (o Dragão do Líbano é opcional e o áugure é um
// chefe de cena do Ato I; os dois ficam de fora)
const principal = chefes.filter((c) => !['libano_caverna', 'silena_porao'].includes(c.id));
for (let i = 1; i < principal.length; i++) {
  if (principal[i].ttk < principal[i - 1].ttk * 0.5) {
    falhas++;
    linha(`  FALHOU: ${principal[i].id} dura menos da metade de ${principal[i - 1].id}`);
  }
}

linha('\n# Poço (nível 1 na descida; azuis e experiência do próprio poço)');
let nivelPoco = 1, xpPoco = 0, prox = 40;
for (let n = 1; n < PC.ANDARES; n++) {
  const tipos = PC.BANDO.filter(([min]) => n >= min).map(([, C]) => C);
  const bando = tipos.map((C) => PC.domar(new C(0, 0), n));
  const media = (k) => bando.reduce((a, e) => a + (e[k] || 0), 0) / bando.length;
  const qtd = 4 + Math.floor(n / 8);
  const eq = {
    arma: PC.valorAzul('arma', n), escudo: PC.valorAzul('escudo', n),
    armadura: PC.valorAzul('armadura', n), medalha: PC.valorAzul('medalha', n),
  };
  const j = jorge(nivelPoco, eq);
  const ganho = [qtd * media('xpValue')];
  if (PC.temPrincipe(n) || n === 1 || n % 10 === 0) {
    let s = `  andar ${String(n).padStart(2)} nv ${String(nivelPoco).padStart(2)}  bando ${(media('hpMax') / j.dps).toFixed(1).padStart(4)} s cada`;
    const aguentaBando = j.vida / Math.max(1, media('dmg') - j.def);
    s += `, aguenta ${aguentaBando.toFixed(0).padStart(3)} golpes`;
    if (PC.temPrincipe(n)) {
      const C = PC.PRINCIPES[(n / 7 - 1) % PC.PRINCIPES.length];
      const pr = PC.domar(new C(0, 0), n, PC.fatorPrincipe(n));
      const ttk = pr.hpMax / j.dps;
      const aguenta = j.vida / Math.max(1, pr.dmg - j.def);
      s += ` | eco de ${C.name.padEnd(15)} ${ttk.toFixed(0).padStart(3)} s, ${aguenta.toFixed(1).padStart(5)} golpes${confere(`poco_${n}`, ttk, aguenta)}`;
      ganho.push(pr.xpValue);
    }
    linha(s);
  } else if (PC.temPrincipe(n)) {
    ganho.push(PC.domar(new PC.PRINCIPES[(n / 7 - 1) % PC.PRINCIPES.length](0, 0), n, PC.fatorPrincipe(n)).xpValue);
  }
  xpPoco += ganho.reduce((a, b) => a + b, 0);
  while (xpPoco >= prox) { xpPoco -= prox; prox = Math.round(prox * 1.35); nivelPoco++; }
}
const lua = new PC.DragaoLua(0, 0);
const jl = jorge(nivelPoco, { arma: PC.valorAzul('arma', 76), escudo: PC.valorAzul('escudo', 76), armadura: PC.valorAzul('armadura', 76), medalha: 100 });
const ttkLua = lua.hpMax / jl.dps, aguentaLua = jl.vida / Math.max(1, lua.dmg - jl.def);
linha(`  a Lua: nv ${nivelPoco}, ${ttkLua.toFixed(0)} s, ${aguentaLua.toFixed(1)} golpes${confere('lua', ttkLua, aguentaLua)}`);

console.log(`\n# Resultado\n  ${falhas ? `${falhas} ponto(s) fora da faixa` : 'curva dentro das faixas'}`);
process.exit(falhas ? 1 : 0);
